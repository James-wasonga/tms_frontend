import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowRight, FiCheck, FiCreditCard, FiLock, FiShoppingBag, FiSmartphone } from 'react-icons/fi';
import { FaPaypal } from 'react-icons/fa';
import { CartContext } from '../../contexts';
import { BookingSteps, EmptyState, PageHero } from '../../components/ui';
import usePageTitle from '../../hooks/usePageTitle';
import OrderSummary from './OrderSummary';
import './payment.css';

const methods = [
  { id: 'mpesa', name: 'M-Pesa', desc: 'Get an STK push on your Safaricom line and approve with your PIN.', icon: <FiSmartphone size={22} />, available: true },
  { id: 'card', name: 'Debit / credit card', desc: 'Visa, Mastercard and American Express.', icon: <FiCreditCard size={22} />, available: false },
  { id: 'paypal', name: 'PayPal', desc: 'Pay with your PayPal balance or linked card.', icon: <FaPaypal size={20} />, available: false },
];

export const hasCart = (cart) => Boolean(cart?.busSlug && cart?.seats?.length);

const SelectPayment = () => {
  usePageTitle('Payment');
  const [cart] = useContext(CartContext);
  const navigate = useNavigate();

  if (!hasCart(cart)) {
    return (
      <div className="pay-page">
        <PageHero compact title="Checkout" />
        <div className="container-x pay-container">
          <div className="card">
            <EmptyState
              icon={<FiShoppingBag size={26} />}
              title="No booking in progress"
              description="Search for a bus and pick your seats to continue to payment."
              action={<Link to="/tickets" className="btn btn-primary">Find a bus</Link>}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pay-page">
      <PageHero compact eyebrow="Secure checkout" title="How would you like to pay?">
        <div className="hero-steps"><BookingSteps current={2} /></div>
      </PageHero>

      <div className="container-x pay-container">
        <div className="pay-layout">
          <section className="card pay-main">
            <h2 className="pay-title">Payment method</h2>
            <div className="methods" role="list">
              {methods.map((m) => (
                <button
                  key={m.id}
                  role="listitem"
                  className={`method${m.available ? '' : ' is-disabled'}`}
                  onClick={() => m.available && navigate(`/pay/${m.id}`)}
                  disabled={!m.available}
                >
                  <span className={`method-icon m-${m.id}`}>{m.icon}</span>
                  <span className="method-text">
                    <strong>{m.name} {m.id === 'mpesa' && <span className="badge badge-brand">Recommended</span>}</strong>
                    <span>{m.desc}</span>
                  </span>
                  {m.available ? <FiArrowRight className="method-go" size={18} /> : <span className="badge">Coming soon</span>}
                </button>
              ))}
            </div>
            <ul className="pay-assurances">
              <li><FiLock size={14} /> Your payment is processed by Safaricom — we never see your PIN.</li>
              <li><FiCheck size={14} /> Seats are confirmed as soon as payment is received.</li>
            </ul>
          </section>

          <OrderSummary cart={cart} />
        </div>
      </div>
    </div>
  );
};

export default SelectPayment;
