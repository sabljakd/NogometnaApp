import React, { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './NavDropdown.css';


const NavDropdown = ({ label, items, align = 'right' }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div className={`nav-dropdown ${open ? 'nav-dropdown-open' : ''}`} ref={wrapRef}>
      <button
        type="button"
        className="nav-dropdown-trigger"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
      >
        {label}
        <svg className="nav-dropdown-chevron" viewBox="0 0 10 6" aria-hidden="true" focusable="false">
          <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <div
        className={`nav-dropdown-menu nav-dropdown-menu-${align} ${items.length > 6 ? 'is-wide' : ''}`}
        role="menu"
      >
        {items.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="nav-dropdown-item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            {item.icon && (
              <span className="nav-dropdown-item-icon" aria-hidden="true">
                {item.icon}
              </span>
            )}
            <span className="nav-dropdown-item-body">
              <span className="nav-dropdown-item-label">{item.label}</span>
              {item.description && (
                <span className="nav-dropdown-item-desc">{item.description}</span>
              )}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default NavDropdown;
