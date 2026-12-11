import React, { useState } from 'react';
import Select from 'react-select';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FiCalendar, FiMapPin, FiNavigation, FiSearch, FiRepeat } from 'react-icons/fi';
import useLocations from '../../hooks/useLocations';
import './index.css';

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 52,
    paddingLeft: 32,
    borderRadius: 12,
    borderColor: state.isFocused ? 'var(--brand-500)' : 'var(--ink-200)',
    boxShadow: state.isFocused ? 'var(--ring)' : 'none',
    backgroundColor: '#fff',
    cursor: 'pointer',
    '&:hover': { borderColor: state.isFocused ? 'var(--brand-500)' : 'var(--ink-300)' },
  }),
  valueContainer: (base) => ({ ...base, padding: '2px 8px' }),
  placeholder: (base) => ({ ...base, color: 'var(--ink-400)', fontSize: 15 }),
  singleValue: (base) => ({ ...base, color: 'var(--ink-900)', fontWeight: 600, fontSize: 15 }),
  input: (base) => ({ ...base, fontSize: 15 }),
  indicatorSeparator: () => ({ display: 'none' }),
  dropdownIndicator: (base) => ({ ...base, color: 'var(--ink-400)' }),
  menu: (base) => ({ ...base, borderRadius: 14, overflow: 'hidden', boxShadow: 'var(--shadow-lg)', border: '1px solid var(--ink-200)', marginTop: 6 }),
  menuList: (base) => ({ ...base, padding: 6, maxHeight: 260 }),
  menuPortal: (base) => ({ ...base, zIndex: 1300 }),
  option: (base, state) => ({
    ...base,
    borderRadius: 8,
    padding: '10px 12px',
    fontSize: 15,
    cursor: 'pointer',
    backgroundColor: state.isSelected ? 'var(--brand-600)' : state.isFocused ? 'var(--brand-50)' : 'transparent',
    color: state.isSelected ? '#fff' : 'var(--ink-800)',
    fontWeight: state.isSelected ? 600 : 500,
  }),
  noOptionsMessage: (base) => ({ ...base, fontSize: 14 }),
};

const toOption = (v) => (v ? { value: v, label: v } : null);

/**
 * Route search form. `variant` = "hero" (stacked card) or "bar" (inline strip).
 * Calls onSubmit({ from, to, date }) once valid; reports problems through onError.
 */
const SearchForm = ({ initial = {}, onSubmit, onError, variant = 'hero', submitLabel = 'Search buses' }) => {
  const { list, loading, error } = useLocations();
  const [from, setFrom] = useState(initial.from || '');
  const [to, setTo] = useState(initial.to || '');
  const [date, setDate] = useState(initial.date || null);

  const options = (exclude) => list.filter((n) => n !== exclude).map(toOption);
  const portal = typeof document !== 'undefined' ? document.body : null;

  const submit = (e) => {
    e.preventDefault();
    if (!from) return onError?.('Choose where you are travelling from.');
    if (!to) return onError?.('Choose your destination.');
    if (from === to) return onError?.('Departure and destination must be different.');
    if (!date) return onError?.('Pick a travel date.');
    onSubmit({ from, to, date });
    return undefined;
  };

  const swap = () => { setFrom(to); setTo(from); };
  const noOptions = () => (loading ? 'Loading locations…' : error ? 'Could not load locations' : 'No matching towns');

  return (
    <form className={`search-form sf-${variant}`} onSubmit={submit} noValidate>
      <div className="sf-route">
        <div className="sf-field">
          <span className="sf-label" id="sf-from-label">From</span>
          <div className="sf-control">
            <FiNavigation className="sf-icon" size={16} />
            <Select
              aria-labelledby="sf-from-label"
              inputId="sf-from"
              options={options(to)}
              value={toOption(from)}
              onChange={(o) => setFrom(o?.value || '')}
              placeholder="Leaving from"
              isLoading={loading}
              noOptionsMessage={noOptions}
              styles={selectStyles}
              menuPortalTarget={portal}
              menuPlacement="auto"
            />
          </div>
        </div>

        <button type="button" className="sf-swap" onClick={swap} aria-label="Swap departure and destination" title="Swap">
          <FiRepeat size={16} />
        </button>

        <div className="sf-field">
          <span className="sf-label" id="sf-to-label">To</span>
          <div className="sf-control">
            <FiMapPin className="sf-icon" size={16} />
            <Select
              aria-labelledby="sf-to-label"
              inputId="sf-to"
              options={options(from)}
              value={toOption(to)}
              onChange={(o) => setTo(o?.value || '')}
              placeholder="Going to"
              isLoading={loading}
              noOptionsMessage={noOptions}
              styles={selectStyles}
              menuPortalTarget={portal}
              menuPlacement="auto"
            />
          </div>
        </div>
      </div>

      <div className="sf-field sf-date">
        <label className="sf-label" htmlFor="sf-date">Travel date</label>
        <div className="sf-control">
          <FiCalendar className="sf-icon" size={16} />
          <DatePicker
            id="sf-date"
            selected={date}
            onChange={setDate}
            minDate={new Date()}
            placeholderText="Select date"
            dateFormat="EEE, d MMM yyyy"
            className="input sf-date-input"
            autoComplete="off"
            onFocus={(e) => { e.target.readOnly = true; }}
          />
        </div>
      </div>

      <button type="submit" className="btn btn-primary sf-submit">
        <FiSearch size={18} /> {submitLabel}
      </button>
    </form>
  );
};

export default SearchForm;
