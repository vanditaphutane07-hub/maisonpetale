import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { apiFetch, getImageUrl, PLACEHOLDER_IMAGE } from '../../api';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';

export default function Products() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { setCart } = useCart();
  const { showToast } = useToast();

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sort, setSort] = useState(searchParams.get('sort') || '');
  const [minPrice, setMinPrice] = useState(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('maxPrice') || '');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  // Debounce search input by 300ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load distinct categories from backend
  useEffect(() => {
    let mounted = true;
    async function loadCategories() {
      try {
        const cats = await apiFetch('/api/products/categories');
        if (mounted) setCategories(cats);
      } catch {
        // Ignore category fetch error
      }
    }
    loadCategories();
    return () => {
      mounted = false;
    };
  }, []);

  // Sync filters to URL query params and fetch products
  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedSearch.trim()) params.set('search', debouncedSearch.trim());
    if (category && category !== 'All') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (minPrice !== '') params.set('minPrice', minPrice);
    if (maxPrice !== '') params.set('maxPrice', maxPrice);
    if (page > 1) params.set('page', String(page));
    setSearchParams(params, { replace: true });

    let mounted = true;
    async function loadProducts() {
      setLoading(true);
      try {
        const query = new URLSearchParams(params);
        query.set('page', String(page));
        query.set('limit', '12');

        const data = await apiFetch(`/api/products?${query.toString()}`);
        if (!mounted) return;
        setProducts(data.products || []);
        setTotalPages(data.pages || 1);
        setTotalCount(data.total || 0);
      } catch (err) {
        if (mounted) showToast(err.message || 'Failed to load products.', 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      mounted = false;
    };
  }, [debouncedSearch, category, sort, minPrice, maxPrice, page]);

  // Close modal on Escape key
  useEffect(() => {
    if (!selectedProduct) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setSelectedProduct(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProduct]);

  const handleClearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setCategory('All');
    setSort('');
    setMinPrice('');
    setMaxPrice('');
    setPage(1);
  };

  const handleAddToCart = async (productId) => {
    try {
      const updatedCart = await apiFetch('/api/cart', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity: 1 })
      });
      setCart(updatedCart);
      showToast('Added to your bouquet bag!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not add to cart.', 'error');
    }
  };

  return (
    <div className="page-container">
      {/* Editorial Pinterest-Inspired Floral Hero */}
      <section className="boutique-hero" aria-label="Maison Pétale Seasonal Collection">
        <div>
          <span className="hero-eyebrow">Atelier Collection &bull; Spring / Winter Edit</span>
          <h1 className="hero-title">
            Dreamy Blooms &amp; <em>Keepsake</em> Gifts
          </h1>
          <p className="hero-subtitle">
            Hand-tied garden rose bouquets, preserved heirloom cloches, sunlit dried botanicals, and
            artisanal floral hampers styled in soft blush, sage, and burgundy.
          </p>
          <div className="hero-highlights">
            <span className="hero-highlight-chip">Fresh &amp; Preserved Stems</span>
            <span className="hero-highlight-chip">Ivory Linen Wrapping</span>
            <span className="hero-highlight-chip">Handwritten Note Included</span>
          </div>
        </div>

        <div className="hero-collage" aria-hidden="true">
          <div className="hero-collage-main">
            <img src="/hero-bouquet.jpg" alt="Hand-tied blush peony bouquet" />
          </div>
          <div className="hero-collage-stack">
            <div className="hero-collage-tile">
              <img src="/hero-hatbox.jpg" alt="Parisian velvet floral hatbox" />
            </div>
            <div className="hero-collage-tile">
              <img src="/hero-centerpiece.jpg" alt="Signature floral centerpiece" />
            </div>
          </div>
        </div>
      </section>

      <div className="page-header">
        <div>
          <h2>Floral Boutique</h2>
          <p>
            Curated botanicals ({totalCount} {totalCount === 1 ? 'creation' : 'creations'})
          </p>
        </div>
        {(searchInput || category !== 'All' || sort || minPrice || maxPrice) && (
          <button type="button" className="btn-secondary btn-sm" onClick={handleClearFilters}>
            Reset Filters
          </button>
        )}
      </div>

      {/* Pinterest-style Category Pills */}
      {categories.length > 0 && (
        <div className="category-pills" role="group" aria-label="Quick category filter">
          <button
            type="button"
            className={`category-pill ${category === 'All' ? 'active' : ''}`}
            onClick={() => {
              setCategory('All');
              setPage(1);
            }}
          >
            All Blooms
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`category-pill ${category === cat ? 'active' : ''}`}
              onClick={() => {
                setCategory(cat);
                setPage(1);
              }}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Search, Filter & Sort Controls */}
      <div className="filter-bar">
        <input
          type="text"
          aria-label="Search products by name"
          className="auth-input"
          placeholder="Search peonies, hatboxes, vases..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
        />

        <select
          aria-label="Filter by category"
          className="auth-select"
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort products"
          className="auth-select"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="">Sort: Curated Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>

        <input
          type="number"
          min="0"
          aria-label="Minimum price"
          className="auth-input"
          placeholder="Min $"
          value={minPrice}
          onChange={(e) => {
            setMinPrice(e.target.value);
            setPage(1);
          }}
        />

        <input
          type="number"
          min="0"
          aria-label="Maximum price"
          className="auth-input"
          placeholder="Max $"
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {loading ? (
        <div className="products-grid" aria-busy="true">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div key={n} className="product-card">
              <div className="skeleton skeleton-img" />
              <div className="product-body">
                <div className="skeleton skeleton-title" />
                <div className="skeleton skeleton-text" />
                <div className="skeleton skeleton-text" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="surface-card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <h3 style={{ marginBottom: '8px' }}>No blooms found</h3>
          <p style={{ marginBottom: '18px' }}>
            No floral creations match your current search or price filter.
          </p>
          <button type="button" className="btn-secondary btn-sm" onClick={handleClearFilters}>
            Show All Blooms
          </button>
        </div>
      ) : (
        <>
          <div className="products-grid">
            {products.map((product) => (
              <article key={product._id} className="product-card">
                <div
                  className="product-image-wrap"
                  onClick={() => setSelectedProduct(product)}
                >
                  <img
                    src={getImageUrl(product.image)}
                    alt={product.name}
                    className="product-image"
                    onError={(e) => {
                      e.currentTarget.src = PLACEHOLDER_IMAGE;
                    }}
                  />
                  <div className="product-image-badges">
                    <span className="product-category">{product.category}</span>
                    {product.stock > 0 && product.stock <= 5 && (
                      <span className="low-stock-badge">{product.stock} left</span>
                    )}
                  </div>
                </div>
                <div className="product-body">
                  <h3
                    className="product-title"
                    onClick={() => setSelectedProduct(product)}
                  >
                    {product.name}
                  </h3>
                  <p className="product-desc">
                    {product.description.length > 92
                      ? `${product.description.slice(0, 92)}...`
                      : product.description}
                  </p>
                  <div className="product-footer">
                    <span className="product-price">${product.price.toFixed(2)}</span>
                    <button
                      type="button"
                      className="btn-primary btn-sm"
                      disabled={product.stock < 1}
                      onClick={() => handleAddToCart(product._id)}
                    >
                      {product.stock < 1 ? 'Sold Out' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <span style={{ color: 'var(--text-h)', fontSize: '14px', fontWeight: 600 }}>
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                className="btn-secondary btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {/* Editorial Product Details Modal */}
      {selectedProduct && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-product-title"
          onClick={() => setSelectedProduct(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <img
              src={getImageUrl(selectedProduct.image)}
              alt={selectedProduct.name}
              className="modal-image"
              onError={(e) => {
                e.currentTarget.src = PLACEHOLDER_IMAGE;
              }}
            />
            <div className="modal-details">
              <div>
                <span className="product-category">{selectedProduct.category}</span>
              </div>
              <h2 id="modal-product-title">{selectedProduct.name}</h2>
              <p style={{ lineHeight: 1.7, fontSize: '14.5px' }}>{selectedProduct.description}</p>

              <div className="modal-meta-row">
                <div>
                  <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Atelier Price
                  </div>
                  <strong className="product-price">${selectedProduct.price.toFixed(2)}</strong>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                    Availability
                  </div>
                  <strong style={{ color: selectedProduct.stock > 0 ? 'var(--sage-deep)' : '#9f2936', fontSize: '14px' }}>
                    {selectedProduct.stock > 0 ? `${selectedProduct.stock} in studio` : 'Sold Out'}
                  </strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={selectedProduct.stock < 1}
                  onClick={() => {
                    handleAddToCart(selectedProduct._id);
                    setSelectedProduct(null);
                  }}
                >
                  {selectedProduct.stock < 1 ? 'Sold Out' : 'Add to Cart'}
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setSelectedProduct(null)}
                >
                  Close (Esc)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
