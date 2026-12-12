import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import ProductGrid from '../components/ProductGrid';
import FilterBar from '../components/FilterBar';
import { api } from '../services/api';
import { Sparkles, SlidersHorizontal, Search, X, ChevronLeft, ChevronRight } from 'lucide-react';

const Shop = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const categoryParam = searchParams.get('category');
  const filterParam = searchParams.get('filter');
  const searchParam = searchParams.get('search');

  const [selectedCategory, setSelectedCategory] = useState(categoryParam || 'All');
  const [selectedPriceRange, setSelectedPriceRange] = useState({ label: 'All Prices', min: 0, max: Infinity });
  const [selectedSize, setSelectedSize] = useState('All');
  const [sortBy, setSortBy] = useState('featured');
  const [searchQuery, setSearchQuery] = useState(searchParam || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParam || '');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Sync state when URL params change
  useEffect(() => {
    setSelectedCategory(categoryParam || 'All');
    if (searchParam !== null) {
      setSearchQuery(searchParam);
      setDebouncedSearch(searchParam);
    }
    setPage(1);
  }, [categoryParam, searchParam, filterParam]);

  // Debounce search query to prevent excessive API calls
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = {
        page,
        limit: 12,
        sortBy,
      };
      if (selectedCategory !== 'All') params.category = selectedCategory;
      if (debouncedSearch.trim()) params.keyword = debouncedSearch.trim();
      if (selectedPriceRange.min > 0) params.minPrice = selectedPriceRange.min;
      if (Number.isFinite(selectedPriceRange.max)) params.maxPrice = selectedPriceRange.max;
      if (selectedSize !== 'All') params.size = selectedSize;
      if (filterParam === 'new') params.isNewArrival = 'true';
      if (filterParam === 'featured') params.isFeatured = 'true';
      if (filterParam === 'bestseller') params.isBestSeller = 'true';

      const res = await api.getProducts(params);
      if (res.success) {
        setProducts(res.data || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: (res.data || []).length });
      } else {
        setError(res.message || 'Failed to fetch products');
      }
    } catch {
      setError('Cannot connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, selectedCategory, debouncedSearch, selectedPriceRange, selectedSize, filterParam]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSelectedPriceRange({ label: 'All Prices', min: 0, max: Infinity });
    setSelectedSize('All');
    setSortBy('featured');
    setSearchQuery('');
    setDebouncedSearch('');
    setPage(1);
    setSearchParams({});
  };

  const handleCategoryChange = (cat) => {
    setSelectedCategory(cat);
    setPage(1);
  };

  const handlePriceChange = (range) => {
    setSelectedPriceRange(range);
    setPage(1);
  };

  const handleSizeChange = (size) => {
    setSelectedSize(size);
    setPage(1);
  };

  return (
    <div className="shop-page section-padding">
      <div className="container">
        {/* Shop Page Banner / Title */}
        <div style={{ marginBottom: '36px' }}>
          <span className="section-tag">
            <Sparkles size={14} /> COMPLETE ATELIER WARDROBE
          </span>
          <h1 style={{ fontSize: '2.5rem', color: 'var(--maroon-primary)', marginTop: '4px' }}>
            {selectedCategory === 'All' ? 'All Couture & Ready-to-Wear' : `${selectedCategory} Collection`}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '1rem', marginTop: '6px' }}>
            Showing {products.length} of {pagination.total} authentic hand-tailored garments & accessories
          </p>
        </div>

        {/* Top Control Bar */}
        <div className="shop-top-bar">
          <div style={{ position: 'relative', width: '100%', maxWidth: '360px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search in collection..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 36px 9px 38px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-color)',
                fontSize: '0.9rem',
                outline: 'none',
                background: 'var(--bg-card)'
              }}
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginLeft: 'auto', flexWrap: 'wrap' }}>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <SlidersHorizontal size={16} />
              <span>{mobileFiltersOpen ? 'Hide Filters' : 'Filters'}</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 600 }}>Sort By:</span>
              <select
                className="shop-sort-select"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value);
                  setPage(1);
                }}
              >
                <option value="featured">Featured / Curated</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Highest Customer Rating</option>
                <option value="newest">Newest Additions</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Filter Badges */}
        {(selectedCategory !== 'All' || selectedSize !== 'All' || selectedPriceRange.label !== 'All Prices' || searchQuery) && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', marginBottom: '24px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Filters:</span>
            {selectedCategory !== 'All' && (
              <span className="btn-sm" style={{ background: 'var(--maroon-light)', color: 'var(--maroon-primary)', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                {selectedCategory}
                <button onClick={() => handleCategoryChange('All')}><X size={14} /></button>
              </span>
            )}
            {selectedSize !== 'All' && (
              <span className="btn-sm" style={{ background: 'var(--maroon-light)', color: 'var(--maroon-primary)', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                Size: {selectedSize}
                <button onClick={() => handleSizeChange('All')}><X size={14} /></button>
              </span>
            )}
            {selectedPriceRange.label !== 'All Prices' && (
              <span className="btn-sm" style={{ background: 'var(--maroon-light)', color: 'var(--maroon-primary)', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                {selectedPriceRange.label}
                <button onClick={() => handlePriceChange({ label: 'All Prices', min: 0, max: Infinity })}><X size={14} /></button>
              </span>
            )}
            {searchQuery && (
              <span className="btn-sm" style={{ background: 'var(--maroon-light)', color: 'var(--maroon-primary)', borderRadius: 'var(--radius-full)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                Search: "{searchQuery}"
                <button onClick={() => setSearchQuery('')}><X size={14} /></button>
              </span>
            )}
            <button
              onClick={resetFilters}
              style={{ fontSize: '0.82rem', color: 'var(--maroon-primary)', textDecoration: 'underline', marginLeft: '6px' }}
            >
              Clear All
            </button>
          </div>
        )}

        {/* Main Shop Layout: Sidebar + Product Grid */}
        <div className="shop-layout">
          <div style={{ display: mobileFiltersOpen ? 'block' : undefined }}>
            <FilterBar
              selectedCategory={selectedCategory}
              setSelectedCategory={handleCategoryChange}
              selectedPriceRange={selectedPriceRange}
              setSelectedPriceRange={handlePriceChange}
              selectedSize={selectedSize}
              setSelectedSize={handleSizeChange}
              resetFilters={resetFilters}
              totalResults={pagination.total}
            />
          </div>

          <div>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '64px 20px', color: 'var(--text-muted)' }}>
                Loading Vastrika collection...
              </div>
            ) : error ? (
              <div style={{ textAlign: 'center', padding: '64px 20px' }}>
                <p style={{ color: 'var(--maroon-primary)', marginBottom: '16px' }}>{error}</p>
                <button className="btn btn-primary btn-sm" onClick={fetchProducts}>
                  Retry
                </button>
              </div>
            ) : (
              <>
                <ProductGrid
                  products={products}
                  emptyMessage="No designs found matching your selected filters. Try choosing another category or clearing price filters."
                />

                {/* Pagination */}
                {pagination.pages > 1 && (
                  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '40px', flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft size={16} /> Prev
                    </button>
                    {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-outline'}`}
                        onClick={() => setPage(p)}
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      className="btn btn-outline btn-sm"
                      disabled={page >= pagination.pages}
                      onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                    >
                      Next <ChevronRight size={16} />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop;
