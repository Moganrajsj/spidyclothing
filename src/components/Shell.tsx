import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ArrowRight, Facebook, Instagram, Menu, Search, ShoppingBag, X, Youtube, Heart } from 'lucide-react';
import { formatPrice, getVisibleCategories, productCategoryLabels } from '../lib';
import { useStore } from '../context/StoreContext';
import { useConsent } from '../context/ConsentContext';
import { useCatalog } from '../context/CatalogContext';
import { LEGAL_CONTACT, LEGAL_PAGES } from '../content/legal';

export function Announcement() {
  const [visible, setVisible] = useState(true);
  if (!visible) return null;
  return <div className="announcement"><span>Free shipping above ₹1,499</span><button aria-label="Dismiss announcement" onClick={() => setVisible(false)}><X size={14}/></button></div>;
}
export function Header() {
  const [menu, setMenu] = useState(false); const [search, setSearch] = useState(false); const [query, setQuery] = useState('');
  const { cart } = useStore(); const { products: allProducts } = useCatalog(); const location = useLocation();
  const visibleCategories = useMemo(() => getVisibleCategories(allProducts), [allProducts]);
  const count = cart.reduce((sum, line) => sum + line.quantity, 0);
  const suggestions = query.trim() ? allProducts.filter((product) => `${product.name} ${product.category}`.toLowerCase().includes(query.toLowerCase())).slice(0, 4) : [];
  const close = () => setMenu(false);
  useEffect(()=>{const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape'){setMenu(false);setSearch(false)}};document.addEventListener('keydown',onKey);return()=>document.removeEventListener('keydown',onKey)},[]);
  return <>
    <header className="site-header">
      <button className="icon-button menu-toggle" aria-label="Open menu" onClick={() => setMenu(true)}><Menu/></button>
      <Link className="brand" to="/" aria-label="Spidy Clothing home"><img className="brand-mark" src="/images/spidy-logo.png" alt="" width="35" height="35" decoding="async"/><span className="brand-text">SPIDY CLOTHING</span></Link>
      <nav className="desktop-nav" aria-label="Main navigation"><div className="shop-menu-wrap"><NavLink to="/shop">Shop</NavLink>{visibleCategories.length > 0 && <div className="mega-menu"><div className="mega-categories"><small>SHOP BY CATEGORY</small>{visibleCategories.map(({slug,label,subcategories})=><section key={slug}><Link to={`/shop/${slug}`}>{label}<ArrowRight size={13}/></Link>{subcategories.length>0&&<div className="mega-subcategories">{subcategories.map((subcategory)=><Link key={subcategory} to={`/shop/${slug}?subcategory=${encodeURIComponent(subcategory)}`}>{subcategory}</Link>)}</div>}</section>)}</div><div className="mega-feature"><span>SPIDY CLOTHING</span><strong>Good clothes.<br/>Good days.</strong><Link to="/shop">Explore the collection →</Link></div></div>}</div><NavLink to="/shop?tag=new">New</NavLink><NavLink to="/shop?tag=sale">Sale</NavLink><NavLink to="/wishlist">Wishlist</NavLink><NavLink to="/account">Account</NavLink></nav>
      <div className="header-actions"><button className="icon-button" aria-label="Search" onClick={() => setSearch(!search)}><Search/></button><Link className="icon-button" to="/cart" aria-label="Cart"><ShoppingBag/><span className="count-badge">{count}</span></Link></div>
    </header>
    {search && <div className="search-panel"><div className="search-inner"><Search size={18}/><input autoFocus value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search tees, shirts, denim..." aria-label="Search products"/><button onClick={()=>{setQuery('');setSearch(false)}} aria-label="Close search"><X/></button></div>{suggestions.length>0&&<div className="suggestions">{suggestions.map((product)=><Link key={product.id} to={`/product/${product.slug}`} onClick={()=>setSearch(false)}><img src={product.images[0]} alt=""/><span>{product.name}<small>{productCategoryLabels[product.category]}</small></span><strong>{formatPrice(product.price)}</strong></Link>)}<Link className="all-results" to={`/shop?q=${encodeURIComponent(query)}`} onClick={()=>setSearch(false)}>See all results <ArrowRight size={15}/></Link></div>}</div>}
    <div className={`drawer-shade ${menu?'visible':''}`} onClick={close}/><aside className={`menu-drawer ${menu?'open':''}`} aria-hidden={!menu}><div className="drawer-head"><Link className="brand" to="/" onClick={close}><img className="brand-mark" src="/images/spidy-logo.png" alt="" width="35" height="35" decoding="async"/><span className="brand-text">SPIDY CLOTHING</span></Link><button className="icon-button" onClick={close} aria-label="Close menu"><X/></button></div><button className="drawer-search" onClick={()=>{setMenu(false);setSearch(true)}}><Search size={18}/> Search products</button>{visibleCategories.map(({slug,label,subcategories})=><div className="drawer-category" key={slug}><Link className="drawer-link" to={`/shop/${slug}`} onClick={close}>{label}<ArrowRight size={15}/></Link>{subcategories.length>0&&<div className="drawer-subcategories">{subcategories.map((subcategory)=><Link key={subcategory} to={`/shop/${slug}?subcategory=${encodeURIComponent(subcategory)}`} onClick={close}>{subcategory}</Link>)}</div>}</div>)}<Link className="drawer-link sale-link" to="/shop?tag=sale" onClick={close}>Sale<ArrowRight size={15}/></Link><Link className="drawer-link" to="/store" onClick={close}>Store locator<ArrowRight size={15}/></Link><Link className="drawer-link" to="/about" onClick={close}>About<ArrowRight size={15}/></Link><Link className="drawer-link" to="/contact" onClick={close}>Contact<ArrowRight size={15}/></Link><Link className="drawer-link" to="/wishlist" onClick={close}>Wishlist<ArrowRight size={15}/></Link><Link className="drawer-link" to="/account" onClick={close}>Login / Sign up<ArrowRight size={15}/></Link><Link className="drawer-link" to="/contact" onClick={close}>Track order<ArrowRight size={15}/></Link></aside>
    {location.pathname!=='/checkout'&&<nav className={`mobile-tabs ${location.pathname==='/'?'mobile-tabs-home':''}`} aria-label="Mobile navigation"><NavLink to="/" end><span>⌂</span>Home</NavLink><NavLink to="/shop"><span>▦</span>Shop</NavLink><button onClick={()=>setSearch(true)}><span><Search size={19}/></span>Search</button><NavLink to="/wishlist"><span><Heart size={19}/></span>Wishlist</NavLink><NavLink to="/cart"><span><ShoppingBag size={19}/><b>{count}</b></span>Cart</NavLink></nav>}
  </>;
}
export function Footer() {
  const { openPreferences } = useConsent();
  const { products: allProducts } = useCatalog();
  const visibleCategories = useMemo(() => getVisibleCategories(allProducts), [allProducts]);
  return <footer className="footer">
    <div className="footer-topline"><span>SPIDY CLOTHING · MADE FOR EVERYDAY</span><Link to="/shop?tag=new">Explore the latest <ArrowRight size={16}/></Link></div>
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="brand brand-light" to="/" aria-label="Spidy Clothing home"><img className="brand-mark" src="/images/spidy-logo.png" alt="" width="35" height="35" decoding="async"/><span className="brand-text">SPIDY CLOTHING</span></Link>
        <p>Good clothes for every day.<br/>Find your fit. Make it yours.</p>
        <div className="social-links" aria-label="Follow Spidy Clothing">
          <a aria-label="Instagram" href="https://www.instagram.com/spidy__clothing?obrf=MTZ2d2lpb3pzb29jcQ==" target="_blank" rel="noopener noreferrer"><Instagram/></a>
          <a aria-label="Facebook" href="https://facebook.com" target="_blank" rel="noopener noreferrer"><Facebook/></a>
          <a aria-label="YouTube" href="https://youtube.com/@spidymenswear?si=7exjZ95yDaOThgXR" target="_blank" rel="noopener noreferrer"><Youtube/></a>
        </div>
      </div>
      <nav className="footer-column" aria-label="Shop categories"><h2>Shop</h2><Link to="/shop">Shop all</Link>{visibleCategories.slice(0, 6).map(({ slug, label }) => <Link key={slug} to={`/shop/${slug}`}>{label}</Link>)}</nav>
      <nav className="footer-column" aria-label="Customer care"><h2>Customer care</h2><Link to="/contact">Contact us</Link><Link to="/return-refund-policy">Returns & exchanges</Link><Link to="/contact">Track your order</Link><Link to="/about">About Spidy</Link><Link to="/store">Find a store</Link></nav>
      <div className="footer-note"><span className="footer-note-mark">S/01</span><p>Everyday essentials.<br/>A little more you.</p><Link to="/shop?tag=new">Shop the collection <ArrowRight size={16}/></Link></div>
    </div>
    <div className="footer-legal">
      <nav className="footer-legal-links" aria-label="Legal policies">
        <Link to="/privacy-policy">Privacy Policy</Link>
        <Link to="/cookie-policy">Cookie Policy</Link>
        <Link to="/return-refund-policy">Return, Refund & Exchange Policy</Link>
        <Link to="/terms-and-conditions">Terms & Conditions</Link>
        <button type="button" onClick={openPreferences}>Cookie preferences</button>
      </nav>
      <p>SPIDY CLOTHING · <a href={`mailto:${LEGAL_CONTACT.email}`}>{LEGAL_CONTACT.email}</a> · <a href={`tel:${LEGAL_CONTACT.phoneHref}`}>{LEGAL_CONTACT.phone}</a> · Policies last updated {LEGAL_PAGES['privacy-policy'].lastUpdated}</p>
    </div>
    <section className="footer-signature" aria-label="Spidy Clothing">
      <div className="footer-signature-wordmark" aria-hidden="true">
        <span className="footer-signature-spidy">SPIDY</span>
        <span className="footer-signature-rule"/>
        <div className="footer-signature-base">
          <span className="footer-signature-clothing">CLOTHING</span>
          <span className="footer-signature-motion">
            MOTION STUDY &nbsp;/&nbsp; REVEAL &rarr; SLIDE &rarr; HOLD &rarr; REPEAT
          </span>
        </div>
      </div>
    </section>
    <div className="footer-bottom">
      <span className="footer-copyright">© 2026 Spidy Clothing</span>
      <span className="footer-payments">Cash on delivery · India-wide shipping</span>
      <a className="footer-credit" href="https://www.mjwebdesign.in/" target="_blank" rel="noopener noreferrer"><span className="footer-credit-label">Designed by</span><strong>MJ Web Design</strong></a>
    </div>
  </footer>;
}
export function WhatsAppIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.82 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.83-.11-.42-.14-.97-.32-1.67-.62-2.94-1.27-4.86-4.24-5.01-4.44-.15-.2-1.2-1.59-1.2-3.04 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.84 2.04.91 2.19.07.15.12.32.02.52-.1.2-.15.32-.3.49-.15.17-.31.39-.44.52-.15.15-.3.31-.13.6.17.3.76 1.26 1.64 2.04 1.13 1.01 2.08 1.32 2.38 1.47.3.15.47.12.64-.07.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.03.97.3.15.49.22.57.35.07.12.07.72-.17 1.4z" />
    </svg>
  );
}
export function WhatsAppFloat() {
  return (
    <a
      className="whatsapp-float"
      href="https://wa.me/919360553223"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Spidy Clothing on WhatsApp (+91 93605 53223)"
      title="Chat on WhatsApp"
    >
      <WhatsAppIcon size={28} />
    </a>
  );
}
export function Toasts() { const { notices } = useStore(); return <div className="toast-stack" aria-live="polite">{notices.map((notice)=><div key={notice.id} className="toast"><span>✓</span>{notice.message}</div>)}</div>; }
