import React, { useContext } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import { CartContext } from '../../contexts';
import { BookingSteps, PageHero } from '../../components/ui';
import usePageTitle from '../../hooks/usePageTitle';
import MPesaPayment from './payment_methods/MPesaPayment';
import OrderSummary from './OrderSummary';
import { hasCart } from './SelectPayment';
import './payment.css';

const Pay = () => {
  const { paymentType } = useParams();
  const [cart] = useContext(CartContext);
  usePageTitle('Pay with M-Pesa');

  // Only M-Pesa is live; anything else (or an empty cart) goes back to the method picker.
  if (paymentType !== 'mpesa' || !hasCart(cart)) return <Navigate to="/payment-gateway" replace />;

  return (
    <div className="pay-page">
      <PageHero compact eyebrow="Secure checkout" title="Pay with M-Pesa">
        <div className="hero-steps"><BookingSteps current={2} /></div>
      </PageHero>

      <div className="container-x pay-container">
        <div className="pay-layout">
          <section className="card pay-main">
            <Link to="/payment-gateway" className="btn btn-ghost btn-sm pay-back"><FiArrowLeft size={15} /> Other payment methods</Link>
            <MPesaPayment />
          </section>
          <OrderSummary cart={cart} />
        </div>
      </div>
    </div>
  );
};

export default Pay;
