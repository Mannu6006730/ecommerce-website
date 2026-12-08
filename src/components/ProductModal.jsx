import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getDiscountPercent } from '../data/initialCatalog';

const VIEW_LABELS = ['Studio Front', 'Detail Zoom', 'Styled View'];

export default function ProductModal() {
  const {
    selectedProduct,
    setSelectedProduct,
    addToCart,
    wishlist,
    toggleWishlist,
    setIsCartOpen,
  } = useStore();

  const [selectedVariant, setSelectedVariant] = useState('');
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [overrideColorImg, setOverrideColorImg] = useState(null);
  const [pincode, setPincode] = useState('');
  const [pinStatus, setPinStatus] = useState(null);

  const selectedId = selectedProduct?.id;

  useEffect(() => {
    if (selectedProduct) {
      setSelectedVariant(selectedProduct.variants?.[0] || 'Standard');
      setSelectedColorIdx(0);
      setQty(1);
      setActiveImageIdx(0);
      setOverrideColorImg(null);
      setPinStatus(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const gallery = useMemo(() => {
    if (!selectedProduct) return [];
    return Array.isArray(selectedProduct.images) && selectedProduct.images.length > 0
      ? selectedProduct.images
      : [selectedProduct.image];
  }, [selectedProduct]);

  const colorOptions = useMemo(() => {
    if (!selectedProduct) return [];
    if (Array.isArray(selectedProduct.colorOptions) && selectedProduct.colorOptions.length > 0) {
      return selectedProduct.colorOptions;
    }
    if (Array.isArray(selectedProduct.swatches) && selectedProduct.swatches.length > 0) {
      return selectedProduct.swatches.map((hex, idx) => ({
        name: `Shade ${idx + 1}`,
        hex,
        image: gallery[idx % gallery.length],
      }));
    }
    return [];
  }, [selectedProduct, gallery]);

  if (!selectedProduct) return null;

  const activeColor = colorOptions[selectedColorIdx] || null;
  const displayedImage =
    overrideColorImg || gallery[activeImageIdx] || selectedProduct.image;

  const isWishlisted = wishlist.includes(selectedProduct.id);
  const discount = getDiscountPercent(
    selectedProduct.price,
    selectedProduct.originalPrice
  );

  const buildCartPayload = () => {
    const finalVariant = activeColor
      ? `${activeColor.name} • ${selectedVariant}`
      : selectedVariant;
    const item = activeColor
      ? { ...selectedProduct, image: activeColor.image || selectedProduct.image }
      : selectedProduct;
    return { item, finalVariant };
  };

  const handleBuyNow = () => {
    const { item, finalVariant } = buildCartPayload();
    addToCart(item, finalVariant, qty);
    setSelectedProduct(null);
    setIsCartOpen(true);
  };

  const handleSelectColor = (idx) => {
    setSelectedColorIdx(idx);
    const opt = colorOptions[idx];
    if (opt?.image) {
      setOverrideColorImg(opt.image);
    }
  };

  const handlePrevImg = () => {
    setOverrideColorImg(null);
    setActiveImageIdx((prev) => (prev - 1 + gallery.length) % gallery.length);
  };

  const handleNextImg = () => {
    setOverrideColorImg(null);
    setActiveImageIdx((prev) => (prev + 1) % gallery.length);
  };

  const handleCheckPin = (e) => {
    e.preventDefault();
    const cleaned = pincode.trim();
    if (/^\d{6}$/.test(cleaned)) {
      const days = Number(cleaned[0]) <= 4 ? '2–3 business days' : '3–4 business days';
      setPinStatus({
        ok: true,
        text: `Express delivery to ${cleaned} in ${days}. COD & Easy Returns available.`,
      });
    } else {
      setPinStatus({ ok: false, text: 'Enter a valid 6-digit Indian PIN code.' });
    }
  };

  return (
    <div
      className="overlay center"
      role="dialog"
      aria-modal="true"
      aria-label={selectedProduct.title}
      onClick={() => setSelectedProduct(null)}
    >
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-header">
          <span className="panel-title">
            <span>{selectedProduct.category}</span>
            {selectedProduct.sku && (
              <span style={{ fontSize: '0.74rem', color: 'var(--ink-subtle)', fontWeight: 500 }}>
                SKU: {selectedProduct.sku}
              </span>
            )}
          </span>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setSelectedProduct(null)}
            aria-label="Close product preview"
          >
            <X size={18} />
          </button>
        </div>

        <div className="panel-body">
          <div className="detail-grid">
            {/* Multi-Image Product Gallery */}
            <div className="detail-gallery">
              <div className="detail-img-wrap">
                <img
                  src={displayedImage}
                  alt={`${selectedProduct.title}${activeColor ? ` - ${activeColor.name}` : ''}`}
                />

                {gallery.length > 1 && (
                  <>
                    <button
                      type="button"
                      className="gallery-nav-btn prev"
                      onClick={handlePrevImg}
                      aria-label="Previous image"
                    >
                      <ChevronLeft size={17} />
                    </button>
                    <button
                      type="button"
                      className="gallery-nav-btn next"
                      onClick={handleNextImg}
                      aria-label="Next image"
                    >
                      <ChevronRight size={17} />
                    </button>
                    <span className="gallery-counter">
                      {overrideColorImg
                        ? activeColor?.name || 'Color'
                        : `${activeImageIdx + 1} / ${gallery.length}`}
                    </span>
                  </>
                )}
              </div>

              {gallery.length > 1 && (
                <div className="detail-thumbs">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      key={`${selectedProduct.id}-thumb-${idx}`}
                      type="button"
                      className={`detail-thumb-btn ${
                        !overrideColorImg && activeImageIdx === idx ? 'active' : ''
                      }`}
                      onClick={() => {
                        setOverrideColorImg(null);
                        setActiveImageIdx(idx);
                      }}
                    >
                      <img src={imgUrl} alt={`${selectedProduct.title} thumbnail ${idx + 1}`} />
                      <span className="detail-thumb-label">
                        {VIEW_LABELS[idx] || `View ${idx + 1}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    marginBottom: 4,
                    fontSize: '0.8rem',
                  }}
                >
                  <span
                    style={{
                      textTransform: 'uppercase',
                      letterSpacing: '0.1em',
                      fontWeight: 700,
                      color: 'var(--accent)',
                    }}
                  >
                    {selectedProduct.brand || 'S.A Shraddha Enterprises'}
                  </span>
                  <span className="rating-chip">
                    <Star size={14} fill="#d97706" color="#d97706" />
                    {selectedProduct.rating.toFixed(1)} ({selectedProduct.reviewsCount} reviews)
                  </span>
                </div>

                <h2
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-serif)',
                    fontSize: '1.95rem',
                    lineHeight: 1.1,
                  }}
                >
                  {selectedProduct.title}
                </h2>
              </div>

              <div className="price-block">
                <span style={{ fontSize: '1.55rem', fontWeight: 700 }}>
                  {formatINR(selectedProduct.price)}
                </span>
                {selectedProduct.originalPrice > selectedProduct.price && (
                  <>
                    <span className="price-old" style={{ fontSize: '1rem' }}>
                      {formatINR(selectedProduct.originalPrice)}
                    </span>
                    <span className="badge-tag badge-discount">{discount}% OFF</span>
                  </>
                )}
              </div>

              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                {selectedProduct.description}
              </p>

              {/* Interactive Color Selector */}
              {colorOptions.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    Color:{' '}
                    <span style={{ color: 'var(--accent)' }}>{activeColor?.name}</span>
                  </div>
                  <div className="modal-color-chips">
                    {colorOptions.map((opt, idx) => (
                      <button
                        key={`${opt.name}-${idx}`}
                        type="button"
                        className={`modal-color-chip ${selectedColorIdx === idx ? 'active' : ''}`}
                        onClick={() => handleSelectColor(idx)}
                      >
                        <span
                          className="modal-color-dot"
                          style={{ backgroundColor: opt.hex }}
                        />
                        <span>{opt.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedProduct.variants?.length > 0 && (
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                    {selectedProduct.variantLabel || 'Select Option'}:{' '}
                    <span style={{ color: 'var(--accent)' }}>{selectedVariant}</span>
                  </div>
                  <div className="variant-chips">
                    {selectedProduct.variants.map((variant) => (
                      <button
                        key={variant}
                        type="button"
                        className={`variant-chip ${selectedVariant === variant ? 'active' : ''}`}
                        onClick={() => setSelectedVariant(variant)}
                      >
                        {variant}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700 }}>Quantity:</span>
                <div className="qty-stepper">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={14} />
                  </button>
                  <span>{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => q + 1)}
                    aria-label="Increase quantity"
                  >
                    <Plus size={14} />
                  </button>
                </div>
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: selectedProduct.inStock === false ? '#b91c1c' : 'var(--teal)',
                    fontWeight: 600,
                  }}
                >
                  {selectedProduct.inStock === false
                    ? 'Currently Out of Stock'
                    : 'In Stock • Ships in 24h'}
                </span>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{
                    flex: 1,
                    ...(selectedProduct.inStock === false
                      ? { opacity: 0.5, cursor: 'not-allowed' }
                      : {}),
                  }}
                  disabled={selectedProduct.inStock === false}
                  onClick={() => {
                    const { item, finalVariant } = buildCartPayload();
                    addToCart(item, finalVariant, qty);
                    setSelectedProduct(null);
                  }}
                >
                  <ShoppingBag size={16} />
                  <span>{selectedProduct.inStock === false ? 'Out of Stock' : 'Add to Bag'}</span>
                </button>

                <button
                  type="button"
                  className="btn btn-accent"
                  style={{
                    flex: 1,
                    ...(selectedProduct.inStock === false
                      ? { opacity: 0.5, cursor: 'not-allowed' }
                      : {}),
                  }}
                  disabled={selectedProduct.inStock === false}
                  onClick={handleBuyNow}
                >
                  <span>Buy Now</span>
                </button>

                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => toggleWishlist(selectedProduct.id)}
                  aria-label="Toggle wishlist"
                >
                  <Heart
                    size={18}
                    color={isWishlisted ? '#dc2626' : 'currentColor'}
                    fill={isWishlisted ? '#dc2626' : 'none'}
                  />
                </button>
              </div>

              {/* Delivery Estimator */}
              <div className="pincode-box">
                <form
                  onSubmit={handleCheckPin}
                  style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}
                >
                  <MapPin size={15} color="var(--accent)" />
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="Check delivery PIN (e.g. 302001)"
                    style={{
                      flex: 1,
                      minWidth: 150,
                      border: '1px solid var(--border-strong)',
                      borderRadius: 8,
                      padding: '6px 10px',
                      fontSize: '0.82rem',
                      background: 'var(--surface)',
                    }}
                  />
                  <button
                    type="submit"
                    className="btn btn-outline"
                    style={{ padding: '6px 12px', fontSize: '0.78rem' }}
                  >
                    Check
                  </button>
                </form>
                {pinStatus && (
                  <div
                    style={{
                      marginTop: 7,
                      fontSize: '0.78rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      color: pinStatus.ok ? 'var(--teal)' : '#b91c1c',
                      fontWeight: 600,
                    }}
                  >
                    <Truck size={14} />
                    <span>{pinStatus.text}</span>
                  </div>
                )}
              </div>

              {selectedProduct.specs?.length > 0 && (
                <ul className="specs-list">
                  {selectedProduct.specs.map((spec) => (
                    <li key={spec}>
                      <Check size={14} color="var(--teal)" />
                      <span>{spec}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
