import React from 'react';
import { Link } from 'react-router-dom';
import { FaFacebookF, FaXTwitter, FaWhatsapp, FaInstagram } from 'react-icons/fa6';
import { FiPhone, FiMail, FiMapPin, FiArrowRight } from 'react-icons/fi';
import { Logo } from '../ui';
import { SITE } from '../../config/site';
import './index.css';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer no-print">
      <div className="container-x">
        <div className="footer-cta">
          <div>
            <h3>Your next trip is a few taps away.</h3>
            <p>Live seat maps, M-Pesa checkout and an e-ticket on your phone.</p>
          </div>
          <Link to="/tickets" className="btn btn-primary btn-lg">
            Find a bus <FiArrowRight size={18} />
          </Link>
        </div>

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo light />
            <p>{SITE.description}</p>
            <div className="footer-socials">
              <a href={SITE.socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><FaFacebookF size={15} /></a>
              <a href={SITE.socials.twitter} target="_blank" rel="noreferrer" aria-label="X (Twitter)"><FaXTwitter size={15} /></a>
              <a href={SITE.socials.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><FaInstagram size={15} /></a>
              <a href={SITE.whatsappHref} target="_blank" rel="noreferrer" aria-label="WhatsApp"><FaWhatsapp size={15} /></a>
            </div>
          </div>

          <div className="footer-col">
            <h4>Travel</h4>
            <Link to="/tickets">Find buses</Link>
            <Link to="/profile">My trips</Link>
            <Link to="/faqs">Help centre</Link>
            <Link to="/blogs">Travel guides</Link>
          </div>

          <div className="footer-col">
            <h4>Company</h4>
            <Link to="/about">About us</Link>
            <Link to="/contact">Contact</Link>
            <Link to="/owner-register">Sell tickets on MoveLink</Link>
            <Link to="/owner-login">Operator login</Link>
          </div>

          <div className="footer-col">
            <h4>Support</h4>
            <a href={SITE.phoneHref}><FiPhone size={14} /> {SITE.phone}</a>
            <a href={SITE.emailHref}><FiMail size={14} /> {SITE.email}</a>
            <span><FiMapPin size={14} /> {SITE.address}</span>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} {SITE.name}. All rights reserved.</p>
          <nav aria-label="Legal">
            <Link to="/terms">Terms</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/refund-policy">Refunds</Link>
            <Link to="/photo-credits">Photo credits</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
