import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';

const categories = ['Produce', 'Dairy', 'Meat & Seafood', 'Bakery', 'Pantry', 'Frozen', 'Other'];
const initialForm = { name: '', category: 'Produce', quantity: '1', unit: 'piece', expiryDate: '', notes: '' };

function expiryStatus(value) {
  const today = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
  const expiry = Date.parse(`${value}T00:00:00Z`);
  const days = Math.round((expiry - today) / 86_400_000);
  if (days < 0) return { key: 'expired', label: 'Expired' };
  if (days === 0) return { key: 'today', label: 'Today' };
  if (days === 1) return { key: 'soon', label: 'Tomorrow' };
  if (days <= 7) return { key: 'soon', label: `In ${days} days` };
  return { key: 'fresh', label: 'Fresh' };
}

function formatDate(value) {
  return new Date(`${value}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

function Icon({ name, size = 18 }) {
  const paths = {
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    leaf: <><path d="M20 4c-9 0-15 4-15 11a5 5 0 0 0 5 5c7 0 11-6 10-16Z" /><path d="M4 21c3-6 7-9 12-12" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    edit: <><path d="m16 4 4 4L9 19l-5 1 1-5L16 4Z" /><path d="m14 6 4 4" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function App() {
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All categories');
  const [activeFilter, setActiveFilter] = useState('all');
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const lastFocusedRef = useRef(null);
  const modalRef = useRef(null);
  const searchRef = useRef(null);

  const loadItems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { items: result } = await api.listItems({});
      setItems(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadItems(); }, [loadItems]);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    if (lastFocusedRef.current) {
      lastFocusedRef.current.focus?.();
    }
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [modalOpen, closeModal]);

  useEffect(() => {
    if (!modalOpen) return;
    const modal = modalRef.current;
    if (!modal) return;
    const focusableSelector = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
    const focusable = modal.querySelectorAll(focusableSelector);
    const initialFocus = modal.querySelector('input:not([type="hidden"])') || focusable[0];
    if (initialFocus) initialFocus.focus();
    const trap = (e) => {
      if (e.key !== 'Tab') return;
      const els = Array.from(modal.querySelectorAll(focusableSelector)).filter((el) => !el.disabled && el.offsetParent !== null);
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (!modal.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trap);
    return () => document.removeEventListener('keydown', trap);
  }, [modalOpen]);

  const visibleItems = useMemo(() => items.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === 'All categories' || item.category === category;
    const status = expiryStatus(item.expiryDate).key;
    const matchesStatus = activeFilter === 'all' || (activeFilter === 'expiring' ? ['today', 'soon'].includes(status) : status === 'expired');
    return matchesSearch && matchesCategory && matchesStatus;
  }), [items, query, category, activeFilter]);

  const counts = useMemo(() => ({
    total: items.length,
    expired: items.filter((item) => expiryStatus(item.expiryDate).key === 'expired').length,
    expiring: items.filter((item) => ['today', 'soon'].includes(expiryStatus(item.expiryDate).key)).length
  }), [items]);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 2600);
  }

  function openCreate() {
    lastFocusedRef.current = document.activeElement;
    setForm({ ...initialForm });
    setEditingId(null);
    setError('');
    setModalOpen(true);
  }

  function openEdit(item) {
    lastFocusedRef.current = document.activeElement;
    setForm({ name: item.name, category: item.category, quantity: String(item.quantity), unit: item.unit, expiryDate: item.expiryDate, notes: item.notes || '' });
    setEditingId(item._id);
    setError('');
    setModalOpen(true);
  }

  async function submitItem(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await api.updateItem(editingId, form);
        showNotice('Item updated');
      } else {
        await api.createItem(form);
        showNotice('Added to your pantry');
      }
      closeModal();
      await loadItems();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem(item) {
    if (!window.confirm(`Remove ${item.name} from your pantry?`)) return;
    setError('');
    try {
      await api.deleteItem(item._id);
      showNotice('Item removed');
      await loadItems();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const filters = [
    { key: 'all', label: 'All items', icon: 'grid', count: counts.total },
    { key: 'expiring', label: 'Expiring soon', icon: 'clock', count: counts.expiring },
    { key: 'expired', label: 'Expired', icon: 'check', count: counts.expired }
  ];

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">Skip to pantry</a>
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="PantryPal home">
          <span className="brand-mark" aria-hidden="true"><Icon name="leaf" size={21} /></span>
          <span>pantry<span className="brand-light">pal</span><small>LESS WASTE, MORE TASTE</small></span>
        </a>
        <div className="side-label">YOUR KITCHEN</div>
        <nav className="side-nav" aria-label="Pantry filters">
          {filters.map((filter) => <button key={filter.key} type="button" aria-label={`${filter.label}, ${filter.count} items`} aria-pressed={activeFilter === filter.key} className={`nav-item ${activeFilter === filter.key ? 'active' : ''}`} onClick={() => setActiveFilter(filter.key)}>
            <Icon name={filter.icon} size={17} /><span>{filter.label}</span><span className={`nav-count ${filter.key === 'expiring' ? 'alert-count' : ''}`} aria-hidden="true">{filter.count}</span>
          </button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="tip-card"><span className="tip-icon" aria-hidden="true"><Icon name="leaf" size={17} /></span><strong>A little reminder</strong><p>Keeping track of what you have is the first step to wasting less.</p><span className="tip-spark" aria-hidden="true">✳</span></div>
          <div className="profile"><div className="avatar" aria-hidden="true">K</div><div><strong>My Kitchen</strong><small>Personal pantry</small></div><span className="profile-dot" aria-hidden="true" /></div>
        </div>
      </aside>

      <main id="main-content" className="main-content" tabIndex={-1}>
        <header className="topbar"><div className="breadcrumb">My kitchen <span aria-hidden="true">/</span> <b>Pantry</b></div><div className="topbar-right"><span className="today-date"><Icon name="clock" size={15} /> {new Date().toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</span><span className="avatar small-avatar" aria-hidden="true">K</span></div></header>
        <section className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow"><span className="eyebrow-line" aria-hidden="true" /> YOUR KITCHEN, AT A GLANCE</div><h1>Good things<br />in <span>the pantry.</span></h1><p className="subheading">Know what you have. Use what you love. Waste a little less.</p></div>
            <div className="illustration" aria-hidden="true"><div className="sun-disc" /><div className="plant-stem stem-one"><i /><i /><i /></div><div className="plant-stem stem-two"><i /><i /><i /></div><div className="jar jar-back"><div className="jar-lid" /><div className="jar-label">OATS</div><div className="jar-fill" /></div><div className="jar jar-front"><div className="jar-lid" /><div className="jar-label">GOOD<br />STUFF</div><div className="jar-fill" /></div></div>
          </div>

          <div className="stats-row">
            <div className="stat-card"><div className="stat-top"><span className="stat-label">IN YOUR PANTRY</span><span className="stat-icon green" aria-hidden="true"><Icon name="grid" size={16} /></span></div><div className="stat-number">{counts.total}<small> items</small></div><div className="stat-foot"><span className="tiny-dot green-dot" aria-hidden="true" /> Everything in one place</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-label">USE THESE SOON</span><span className="stat-icon amber" aria-hidden="true"><Icon name="clock" size={16} /></span></div><div className="stat-number">{counts.expiring}<small> items</small></div><div className="stat-foot"><span className="tiny-dot amber-dot" aria-hidden="true" /> Expiring in the next 7 days</div></div>
            <div className="stat-card"><div className="stat-top"><span className="stat-label">PAST THEIR PRIME</span><span className="stat-icon rose" aria-hidden="true"><Icon name="check" size={16} /></span></div><div className="stat-number">{counts.expired}<small> items</small></div><div className="stat-foot"><span className="tiny-dot rose-dot" aria-hidden="true" /> Check these before you cook</div></div>
          </div>

          <div className="inventory-header"><div><div className="eyebrow"><span className="eyebrow-line" aria-hidden="true" /> THE GOOD STUFF</div><h2>Your pantry <span>list</span></h2></div><button type="button" className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Add an item</button></div>
          <div className="toolbar">
            <label className="search-box"><Icon name="search" size={18} /><span className="visually-hidden">Search pantry</span><input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find something..." aria-label="Search pantry" />{query && <button type="button" className="clear-search" onClick={() => { setQuery(''); searchRef.current?.focus(); }} aria-label="Clear search"><Icon name="close" size={14} /></button>}</label>
            <label className="category-select-label"><span aria-hidden="true">Category</span><span className="visually-hidden">Filter by category</span><select value={category} onChange={(event) => setCategory(event.target.value)} aria-label="Filter by category"><option>All categories</option>{categories.map((option) => <option key={option}>{option}</option>)}</select></label>
            <span className="item-total" aria-live="polite">{visibleItems.length} {visibleItems.length === 1 ? 'item' : 'items'}</span>
          </div>

          {error && !modalOpen && <div className="error-banner" role="alert">{error}<button type="button" onClick={loadItems}>Try again</button></div>}
          {loading ? <div className="loading-state" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" /> Gathering the good stuff...</div> : visibleItems.length ? <div className="item-grid">
            {visibleItems.map((item) => {
              const status = expiryStatus(item.expiryDate);
              const emoji = { Produce: '🥑', Dairy: '🥛', 'Meat & Seafood': '🐟', Bakery: '🥖', Pantry: '🫙', Frozen: '🫐', Other: '🍋' }[item.category];
              return <article className="item-card" key={item._id}>
                <div className={`item-art art-${categories.indexOf(item.category) % 4}`} aria-hidden="true"><span className="category-chip">{item.category}</span><span className="item-emoji">{emoji}</span><div className="art-decoration" /></div>
                <div className="item-details"><div className="item-title-row"><h3>{item.name}</h3><span className={`status-pill status-${status.key}`}>{status.label}: {item.expiryDate}</span></div><p className="item-quantity">{item.quantity} {item.unit}</p><div className="item-meta"><span className="expiry-meta"><Icon name="clock" size={14} /> Best by {formatDate(item.expiryDate)}</span><div className="item-actions"><button type="button" onClick={() => openEdit(item)} aria-label={`Edit ${item.name}`} title="Edit"><Icon name="edit" size={15} /></button><button type="button" onClick={() => deleteItem(item)} aria-label={`Remove ${item.name}`} title="Remove"><Icon name="trash" size={15} /></button></div></div>{item.notes && <p className="item-note">{item.notes}</p>}</div>
              </article>;
            })}
          </div> : <div className="empty-state"><span className="empty-emoji" aria-hidden="true">{activeFilter === 'all' ? '🧺' : '🌿'}</span><h3>{activeFilter === 'all' ? 'Your pantry is a blank canvas.' : 'All clear for now.'}</h3><p>{activeFilter === 'all' ? 'Add your first item and let’s make a little less waste together.' : 'No items in this view. That’s something to feel good about.'}</p>{activeFilter === 'all' && <button type="button" className="primary-button" onClick={openCreate}><Icon name="plus" size={17} /> Add your first item</button>}</div>}
          <footer className="page-footer"><span>Made for a more mindful kitchen <span className="footer-heart" aria-hidden="true">♥</span></span><span>LESS WASTE, MORE TASTE</span></footer>
        </section>
      </main>

      {notice && <div className="toast" role="status" aria-live="polite"><span aria-hidden="true">✓</span> {notice}</div>}
      {modalOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}>
        <section ref={modalRef} className="item-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-heading"><div><div className="eyebrow"><span className="eyebrow-line" aria-hidden="true" /> {editingId ? 'MAKE A CHANGE' : 'A NEW ADDITION'}</div><h2 id="modal-title">{editingId ? 'Edit an item' : 'Add to your pantry'}</h2></div><button type="button" className="modal-close" onClick={closeModal} aria-label="Close"><Icon name="close" /></button></div>
          <form onSubmit={submitItem}>
            <label className="form-field full-field">Item name<input autoFocus required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Avocados" /></label>
            <div className="form-row"><label className="form-field">Category<select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}>{categories.map((option) => <option key={option}>{option}</option>)}</select></label><label className="form-field">Quantity<input required type="number" min="0.01" max="100000" step="any" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} /></label></div>
            <div className="form-row"><label className="form-field">Unit<input required maxLength="20" value={form.unit} onChange={(event) => setForm({ ...form, unit: event.target.value })} placeholder="pieces, cartons..." /></label><label className="form-field">Best by<input required type="date" value={form.expiryDate} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} /></label></div>
            <label className="form-field full-field">A little note <span className="optional">(optional)</span><textarea rows="2" maxLength="240" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Anything worth remembering?" /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="modal-actions"><button type="button" className="secondary-button" onClick={closeModal}>Cancel</button><button type="submit" className="primary-button" disabled={saving}>{saving ? 'Saving...' : <><Icon name="plus" size={17} /> {editingId ? 'Save changes' : 'Add to pantry'}</>}</button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}

export default App;
