import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiAlertCircle, FiAlertTriangle, FiPhone, FiRefreshCw, FiSmartphone } from 'react-icons/fi';
import { CartContext, UserContext } from '../../../contexts';
import { Spinner } from '../../../components/ui';
import { DataURLS } from '../../../utils/DataURLS';
import { request } from '../../../utils/api';
import { formatKES } from '../../../utils/format';
import { EMPTY_CART, storage } from '../../../utils/storage';
import { SITE } from '../../../config/site';

const POLL_MS = 3000;
const MAX_POLLS = 25; // ~75 seconds

// Normalises 07XX / 01XX / 2547XX / +2547XX into 2547XXXXXXXX.
export const normalisePhone = (raw) => {
  const d = String(raw || '').replace(/\D/g, '');
  if (/^254[17]\d{8}$/.test(d)) return d;
  if (/^0[17]\d{8}$/.test(d)) return `254${d.slice(1)}`;
  if (/^[17]\d{8}$/.test(d)) return `254${d}`;
  return null;
};

const FAILURE_MESSAGES = {
  1: 'Your M-Pesa balance is too low for this payment.',
  1032: 'The payment request was cancelled on your phone.',
  1037: 'We couldn’t reach your phone. Make sure it’s on and has network, then try again.',
  2001: 'The M-Pesa PIN entered was incorrect.',
};

const MPesaPayment = () => {
  const [cart, setCart] = useContext(CartContext);
  const [userData] = useContext(UserContext);
  const navigate = useNavigate();
  const token = userData?.data?.token;

  const [phone, setPhone] = useState(userData?.data?.user?.phone || '');
  const [phoneError, setPhoneError] = useState('');
  // form | sending | waiting | timeout | saving | failed | unsaved
  const [step, setStep] = useState('form');
  const [message, setMessage] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);

  const pollRef = useRef(null);
  const tickRef = useRef(null);
  const checkoutIdRef = useRef(null);
  const mounted = useRef(true);

  const total = (Number(cart.fare) || 0) * (cart.seats?.length || 0);

  const stopTimers = () => {
    clearInterval(pollRef.current);
    clearInterval(tickRef.current);
    pollRef.current = null;
    tickRef.current = null;
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stopTimers(); };
  }, []);

  const saveBooking = useCallback(async () => {
    setStep('saving');
    const ref = checkoutIdRef.current;
    const res = await request(DataURLS.createBooking, {
      method: 'POST',
      token,
      body: {
        busSlug: cart.busSlug,
        seats: cart.seats,
        seatsInfo: cart.seatsInfo,
        from: cart.pickupPoint,
        to: cart.destination,
        date: cart.date,
        amount: total,
        paymentType: 'M_PESA',
        paymentRef: ref,
        phone: normalisePhone(phone),
      },
    });
    if (!mounted.current) return;

    if (!res.ok) {
      setMessage(res.error);
      setStep('unsaved');
      return;
    }

    const saved = res.data?.data || res.data || {};
    const booking = {
      id: saved._id || saved.id || ref,
      reference: ref,
      createdAt: saved.createdAt || new Date().toISOString(),
      pickupPoint: cart.pickupPoint,
      destination: cart.destination,
      date: cart.date,
      bus: cart.bus,
      departureTime: cart.departureTime,
      fare: cart.fare,
      total,
      seatsInfo: cart.seatsInfo,
      bookedBy: userData?.data?.user?.name || '',
      paymentType: 'M-Pesa',
      phone: normalisePhone(phone),
    };
    storage.setLastBooking(booking);
    storage.clearCart();
    setCart(EMPTY_CART);
    navigate('/ticket-confirmation', { replace: true, state: { booking } });
  }, [cart, phone, setCart, navigate, token, total, userData]);

  const checkStatus = useCallback(async () => {
    const res = await request(`${DataURLS.mpesaStatus}/${checkoutIdRef.current}`, { token, timeout: 15000 });
    if (!mounted.current) return 'stopped';
    const code = res.data?.ResultCode;
    // While Safaricom is still processing, the query errors out without a ResultCode.
    if (code === undefined || code === null) return 'pending';
    if (String(code) === '0') return 'paid';
    stopTimers();
    setMessage(FAILURE_MESSAGES[Number(code)] || res.data?.ResultDesc || 'The payment was not completed.');
    setStep('failed');
    return 'failed';
  }, [token]);

  const startPolling = useCallback(() => {
    stopTimers();
    let polls = 0;
    setSecondsLeft(Math.round((POLL_MS * MAX_POLLS) / 1000));
    tickRef.current = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    pollRef.current = setInterval(async () => {
      polls += 1;
      const result = await checkStatus();
      if (result === 'paid') { stopTimers(); saveBooking(); return; }
      if (result !== 'pending') return;
      if (polls >= MAX_POLLS) { stopTimers(); if (mounted.current) setStep('timeout'); }
    }, POLL_MS);
  }, [checkStatus, saveBooking]);

  const pay = async (e) => {
    e?.preventDefault();
    if (step === 'sending' || step === 'waiting') return;
    const formatted = normalisePhone(phone);
    if (!formatted) { setPhoneError('Enter a valid Safaricom number, e.g. 0712 345 678.'); return; }
    if (total <= 0) { setPhoneError('Your booking total is invalid. Please reselect your seats.'); return; }
    setPhoneError('');
    setMessage('');
    setStep('sending');

    const res = await request(DataURLS.mpesaSTK, {
      method: 'POST',
      token,
      body: { phone: formatted, amount: total, busSlug: cart.busSlug, seats: cart.seats, from: cart.pickupPoint, to: cart.destination },
    });
    if (!mounted.current) return;

    if (res.ok && String(res.data?.ResponseCode) === '0' && res.data?.CheckoutRequestID) {
      checkoutIdRef.current = res.data.CheckoutRequestID;
      setStep('waiting');
      startPolling();
    } else {
      setMessage(res.data?.errorMessage || res.error || 'We couldn’t send the M-Pesa request. Please try again.');
      setStep('failed');
    }
  };

  const recheck = async () => {
    setStep('waiting');
    const result = await checkStatus();
    if (result === 'paid') saveBooking();
    else if (result === 'pending') startPolling();
  };

  const reset = () => { stopTimers(); checkoutIdRef.current = null; setMessage(''); setStep('form'); };

  if (step === 'form' || step === 'sending') {
    return (
      <form className="mpesa" onSubmit={pay} noValidate>
        <div className="mpesa-brand">
          <span className="mpesa-logo">M-PESA</span>
          <div>
            <h2>Pay {formatKES(total)}</h2>
            <p>We’ll send a payment request to your phone. Enter your M-Pesa PIN to approve it.</p>
          </div>
        </div>

        <div className="field">
          <label htmlFor="mpesa-phone">Safaricom phone number</label>
          <div className="input-wrap">
            <FiPhone className="input-icon" size={16} />
            <input
              id="mpesa-phone"
              className={`input has-icon${phoneError ? ' is-invalid' : ''}`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0712 345 678"
              value={phone}
              onChange={(e) => { setPhone(e.target.value); setPhoneError(''); }}
              aria-invalid={!!phoneError}
              aria-describedby="mpesa-phone-hint"
              disabled={step === 'sending'}
            />
          </div>
          {phoneError
            ? <span className="field-error" id="mpesa-phone-hint">{phoneError}</span>
            : <span className="field-hint" id="mpesa-phone-hint">Formats: 07XX XXX XXX, 01XX XXX XXX or 2547XX XXX XXX</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={step === 'sending'}>
          {step === 'sending' ? <><Spinner /> Sending request…</> : <>Send payment request · {formatKES(total)}</>}
        </button>
      </form>
    );
  }

  if (step === 'waiting' || step === 'saving') {
    return (
      <div className="pay-status">
        <div className="phone-anim" aria-hidden="true"><FiSmartphone size={34} /><span className="ring" /></div>
        <h2>{step === 'saving' ? 'Payment received — issuing your ticket' : 'Check your phone'}</h2>
        <p>
          {step === 'saving'
            ? 'Hang tight, we’re confirming your seats.'
            : <>We sent an M-Pesa request to <strong>{phone}</strong>. Enter your PIN to pay <strong>{formatKES(total)}</strong>.</>}
        </p>
        <div className="status-row">
          <Spinner />
          <span>{step === 'saving' ? 'Confirming booking…' : `Waiting for confirmation${secondsLeft ? ` · ${secondsLeft}s` : '…'}`}</span>
        </div>
        {step === 'waiting' && <button className="btn btn-ghost btn-sm" onClick={reset}>Didn’t get a prompt? Start again</button>}
      </div>
    );
  }

  if (step === 'timeout') {
    return (
      <div className="pay-status">
        <span className="status-icon warn"><FiAlertTriangle size={28} /></span>
        <h2>Still waiting for M-Pesa</h2>
        <p>We haven’t received a confirmation yet. If you already entered your PIN, tap <strong>Check again</strong> — don’t pay twice.</p>
        <div className="status-actions">
          <button className="btn btn-primary" onClick={recheck}><FiRefreshCw size={16} /> Check again</button>
          <button className="btn btn-outline" onClick={reset}>Start over</button>
        </div>
      </div>
    );
  }

  if (step === 'unsaved') {
    return (
      <div className="pay-status">
        <span className="status-icon warn"><FiAlertTriangle size={28} /></span>
        <h2>Payment received, booking not confirmed</h2>
        <p>Your M-Pesa payment went through but we couldn’t save your booking{message ? `: ${message}` : '.'} Please retry — you will <strong>not</strong> be charged again.</p>
        <div className="ref-box">
          <span>Payment reference</span>
          <code>{checkoutIdRef.current}</code>
        </div>
        <div className="status-actions">
          <button className="btn btn-primary" onClick={saveBooking}><FiRefreshCw size={16} /> Retry booking</button>
          <a className="btn btn-outline" href={SITE.phoneHref}>Call support</a>
        </div>
        <p className="fine">If this keeps happening, contact {SITE.email} with the reference above.</p>
      </div>
    );
  }

  // failed
  return (
    <div className="pay-status">
      <span className="status-icon err"><FiAlertCircle size={28} /></span>
      <h2>Payment not completed</h2>
      <p>{message || 'Something went wrong with the payment.'} You have not been charged.</p>
      <div className="status-actions">
        <button className="btn btn-primary" onClick={reset}>Try again</button>
      </div>
    </div>
  );
};

export default MPesaPayment;
