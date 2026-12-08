import { useMemo, useState } from 'react';
import { Eye, Heart, ShoppingBag, Star } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR, getDiscountPercent } from '../data/initialCatalog';

export default function ProductCard({ product }) {
  const { wishlist, toggleWishlist, addToCart, setSelectedProduct } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const discount = getDiscountPercent(product.price, product.originalPrice);

  const gallery = useMemo(
    () =>
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : [product.image],
    [product.images, product.image]
  );

  const colorOptions = useMemo(() => {
    if (Array.isArray(product.colorOptions) && product.colorOptions.length > 0) {
      return product.colorOptions;
    }
    if (Array.isArray(product.swatches) && product.swatches.length > 0) {
      return product.swatches.map((hex, idx) => ({
        name: `Shade ${idx + 1}`,
        hex,
        image: gallery[idx % gallery.length],
      }));
    }
    return [];
  }, [product.colorOptions, product.swatches, gallery]);

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [activeGalleryIdx, setActiveGalleryIdx] = useState(null);
  const [isHovered, setIsHovered] = useState(false);

  const activeColor = colorOptions[selectedColorIdx] || null;

  let displayedSrc = activeColor?.image || gallery[0] || product.image;
  if (activeGalleryIdx !== null) {
    displayedSrc = gallery[activeGalleryIdx] || displayedSrc;
  } else if (isHovered && selectedColorIdx === 0 && gallery.length > 1) {
    displayedSrc = gallery[1];
  }

  const handleSelectColor = (idx, e) => {
    e.stopPropagation();
    setSelectedColorIdx(idx);
    setActiveGalleryIdx(null);
  };

  const handleAddToBag = () => {
    const baseVariant = product.variants?.[0] || 'Standard';
    const finalVariant = activeColor ? `${activeColor.name} • ${baseVariant}` : baseVariant;
    const itemToAdd = activeColor
      ? { ...product, image: activeColor.image || product.image }
      : product;
    addToCart(itemToAdd, finalVariant, 1);
  };

  return (
    <article
      className="product-card"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => {
        setIsHovered(false);
        setActiveGalleryIdx(null);
      }}
    >
      <div className="product-thumb" onClick={() => setSelectedProduct(product)}>
        <img src={displayedSrc} alt={product.title} loading="lazy" />

        <div className="product-badges">
          {product.inStock === false && (
            <span className="badge-tag" style={{ background: '#991b1b' }}>
              Out of Stock
            </span>
          )}
          {product.badge && <span className="badge-tag">{product.badge}</span>}
          {discount > 0 && (
            <span className="badge-tag badge-discount">{discount}% OFF</span>
          )}
        </div>

        <button
          type="button"
          className={`wishlist-fab ${isWishlisted ? 'active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
        </button>

        <div className="quick-view-bar">
          <button
            type="button"
            className="btn btn-outline"
            style={{ width: '100%', background: 'rgba(255,255,255,0.96)' }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedProduct(product);
            }}
          >
            <Eye size={14} />
            <span>Quick View</span>
          </button>
        </div>

        {gallery.length > 1 && (
          <div
            className="card-gallery-dots"
            onClick={(e) => e.stopPropagation()}
            aria-label="Switch product view"
          >
            {gallery.map((_imgUrl, idx) => (
              <button
                key={`${product.id}-dot-${idx}`}
                type="button"
                className={`card-gallery-dot ${
                  (activeGalleryIdx ?? (isHovered && selectedColorIdx === 0 ? 1 : 0)) === idx
                    ? 'active'
                    : ''
                }`}
                onClick={() => setActiveGalleryIdx(idx)}
                aria-label={`View image ${idx + 1}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="product-body">
        <div className="product-brand-row">
          <span>{product.brand || product.category}</span>
          <span className="rating-chip">
            <Star size={12} fill="#d97706" color="#d97706" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <h3 className="product-title" onClick={() => setSelectedProduct(product)}>
          {product.title}
        </h3>

        {colorOptions.length > 0 && (
          <div className="swatch-row" aria-label="Select product color">
            {colorOptions.map((opt, idx) => (
              <button
                key={`${product.id}-color-${opt.hex}-${idx}`}
                type="button"
                className={`swatch-btn ${selectedColorIdx === idx ? 'active' : ''}`}
                style={{ backgroundColor: opt.hex }}
                title={opt.name}
                aria-label={`Select color ${opt.name}`}
                aria-pressed={selectedColorIdx === idx}
                onClick={(e) => handleSelectColor(idx, e)}
              />
            ))}
            {activeColor && (
              <span className="swatch-name-label">{activeColor.name}</span>
            )}
          </div>
        )}

        {product.variants?.length > 0 && (
          <div className="product-variants-preview">
            {product.variants.slice(0, 3).join(' • ')}
            {product.variants.length > 3 ? ` +${product.variants.length - 3}` : ''}
          </div>
        )}

        <div className="product-footer">
          <div className="price-block">
            <span className="price-now">{formatINR(product.price)}</span>
            {product.originalPrice > product.price && (
              <span className="price-old">{formatINR(product.originalPrice)}</span>
            )}
          </div>

          <button
            type="button"
            className="btn btn-primary add-mini-btn"
            disabled={product.inStock === false}
            style={product.inStock === false ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
            onClick={handleAddToBag}
          >
            <ShoppingBag size={14} />
            <span>{product.inStock === false ? 'Sold Out' : 'Add'}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
