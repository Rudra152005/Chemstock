'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import {
  Search,
  Filter,
  ArrowUpDown,
  ShoppingCart,
  Receipt,
  History,
  Beaker,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { getValidUnits, calculateTotalPrice, getUnitType } from '@/lib/utils/unitConverter';

interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string;
  baseUnit: string;
  basePrice: number;
  stockQuantity: number;
}

interface QuoteItem {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  selectedUnit: string;
  convertedQuantity: number;
  unitPrice: number;
  totalPrice: number;
}

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Redirect if not authenticated
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    }
  }, [status, router]);

  // Tab State: 'catalog' | 'quotes' | 'orders'
  const [activeTab, setActiveTab] = useState<'catalog' | 'quotes' | 'orders'>('catalog');

  // Products List State
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  
  // Filters & Query Parameters
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'name' | 'sku' | 'category' | 'stockQuantity' | 'basePrice' | 'createdAt'>('name');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [loadingProducts, setLoadingProducts] = useState(false);

  // Active Quotation Builder State
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [inputQty, setInputQty] = useState<number>(1);
  const [selectedUnit, setSelectedUnit] = useState<string>('');
  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  
  // Quotation History State
  const [savedQuotes, setSavedQuotes] = useState<any[]>([]);
  const [loadingQuotes, setLoadingQuotes] = useState(false);
  
  // Order History State
  const [placedOrders, setPlacedOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // UI feedback
  const [actionLoading, setActionLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Fetch Products
  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const query = new URLSearchParams({
        search,
        category,
        sortBy,
        sortOrder,
        page: page.toString(),
        limit: '6',
      });
      const res = await fetch(`/api/products?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products);
        setCategories(['All', ...data.categories]);
        setTotalProducts(data.total);
        setTotalPages(data.totalPages);
      }
    } catch (err) {
      console.error('Failed to load products', err);
    } finally {
      setLoadingProducts(false);
    }
  };

  // Debounced search trigger
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      setPage(1);
      fetchProducts();
    }, 400);

    return () => clearTimeout(delayDebounce);
  }, [search, category, sortBy, sortOrder]);

  // Fetch when page changes
  useEffect(() => {
    fetchProducts();
  }, [page]);

  // Load selected product defaults
  useEffect(() => {
    if (selectedProduct) {
      const units = getValidUnits(selectedProduct.baseUnit);
      setSelectedUnit(units[0] || selectedProduct.baseUnit);
      setInputQty(1);
    }
  }, [selectedProduct]);

  // Fetch Quotations & Orders
  const fetchQuotes = async () => {
    setLoadingQuotes(true);
    try {
      const res = await fetch('/api/quotations');
      if (res.ok) {
        const data = await res.json();
        setSavedQuotes(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingQuotes(false);
    }
  };

  const fetchOrders = async () => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/orders');
      if (res.ok) {
        const data = await res.json();
        setPlacedOrders(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingOrders(false);
    }
  };

  // Trigger tab fetching
  useEffect(() => {
    if (activeTab === 'quotes') fetchQuotes();
    if (activeTab === 'orders') fetchOrders();
  }, [activeTab]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center">
        <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Loading session...</p>
      </div>
    );
  }

  // Unit and price calculation preview
  let pricePreview = { convertedQuantity: 0, unitPrice: 0, totalPrice: 0 };
  if (selectedProduct && selectedUnit) {
    try {
      pricePreview = calculateTotalPrice(
        selectedProduct.basePrice,
        selectedProduct.baseUnit,
        inputQty || 0,
        selectedUnit
      );
    } catch (e) {
      // incompat units
    }
  }

  // Quote totals
  const quoteTotal = quoteItems.reduce((acc, item) => acc + item.totalPrice, 0);

  // Add Item to Quotation
  const addToQuote = () => {
    if (!selectedProduct || !selectedUnit || inputQty <= 0) return;

    // Check if product already in quote
    const existingIndex = quoteItems.findIndex((qi) => qi.productId === selectedProduct.id);
    const itemToAdd: QuoteItem = {
      productId: selectedProduct.id,
      name: selectedProduct.name,
      sku: selectedProduct.sku,
      quantity: inputQty,
      selectedUnit,
      convertedQuantity: pricePreview.convertedQuantity,
      unitPrice: pricePreview.unitPrice,
      totalPrice: pricePreview.totalPrice,
    };

    if (existingIndex >= 0) {
      const updated = [...quoteItems];
      // Sum quantities if they have the same unit
      if (updated[existingIndex].selectedUnit === selectedUnit) {
        const newQty = updated[existingIndex].quantity + inputQty;
        const newCalc = calculateTotalPrice(
          selectedProduct.basePrice,
          selectedProduct.baseUnit,
          newQty,
          selectedUnit
        );
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty,
          convertedQuantity: newCalc.convertedQuantity,
          totalPrice: newCalc.totalPrice,
        };
      } else {
        // Overwrite or append with different unit. Let's overwrite with new configuration
        updated[existingIndex] = itemToAdd;
      }
      setQuoteItems(updated);
    } else {
      setQuoteItems([...quoteItems, itemToAdd]);
    }

    setSuccessMessage(`Added ${inputQty} ${selectedUnit} of ${selectedProduct.name} to quotation.`);
    setSelectedProduct(null);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Delete Item from Quotation
  const removeFromQuote = (index: number) => {
    setQuoteItems(quoteItems.filter((_, i) => i !== index));
  };

  // Clear current quote
  const clearQuote = () => {
    setQuoteItems([]);
  };

  // Submit Quotation
  const generateQuotation = async () => {
    if (quoteItems.length === 0) return;
    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/quotations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: quoteItems.map((qi) => ({
            productId: qi.productId,
            quantity: qi.quantity,
            selectedUnit: qi.selectedUnit,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate quotation.');

      setSuccessMessage('Quotation generated successfully!');
      setQuoteItems([]);
      setTimeout(() => setSuccessMessage(''), 3000);
      setActiveTab('quotes');
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Place Order directly from current quotation
  const placeOrder = async () => {
    if (quoteItems.length === 0) return;
    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: quoteItems.map((qi) => ({
            productId: qi.productId,
            quantity: qi.quantity,
            orderUnit: qi.selectedUnit,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to place order.');

      setSuccessMessage('Order placed successfully! Inventory updated.');
      setQuoteItems([]);
      setTimeout(() => setSuccessMessage(''), 3000);
      fetchProducts(); // reload product stock quantities
      setActiveTab('orders');
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Convert an existing Quotation to Order
  const convertQuoteToOrder = async (quoteId: string) => {
    setActionLoading(true);
    setErrorMessage('');
    setSuccessMessage('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quotationId: quoteId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to convert quotation.');

      setSuccessMessage(`Order created successfully from Quote #${quoteId.substring(0, 8)}!`);
      setTimeout(() => setSuccessMessage(''), 3000);
      fetchQuotes();
      fetchProducts();
    } catch (err: any) {
      setErrorMessage(err.message);
      // scroll to top to see error
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        {/* Alerts */}
        {errorMessage && (
          <div className="flex items-center gap-3 p-4 bg-rose-500/10 border border-rose-500/25 rounded-xl text-rose-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/25 rounded-xl text-emerald-400 text-sm">
            <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Dashboard Tabs Header */}
        <div className="flex border-b border-slate-800 gap-6">
          <button
            onClick={() => setActiveTab('catalog')}
            className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'catalog'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Beaker className="w-4 h-4" />
            Product Catalog
          </button>
          <button
            onClick={() => setActiveTab('quotes')}
            className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'quotes'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Quotation History
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-4 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'orders'
                ? 'border-emerald-400 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <History className="w-4 h-4" />
            Order History
          </button>
        </div>

        {/* Catalog Tab Content */}
        {activeTab === 'catalog' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Products Catalog list */}
            <div className="lg:col-span-2 space-y-4">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between shadow-lg">
                {/* Search */}
                <div className="relative w-full md:max-w-xs">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search name or SKU..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-100 placeholder-slate-550 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                {/* Filters */}
                <div className="flex w-full md:w-auto gap-3">
                  <div className="flex-1 md:flex-initial flex items-center gap-2">
                    <Filter className="w-4 h-4 text-slate-550" />
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none"
                    >
                      {categories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex-1 md:flex-initial flex items-center gap-2">
                    <ArrowUpDown className="w-4 h-4 text-slate-550" />
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none"
                    >
                      <option value="name">Sort by Name</option>
                      <option value="sku">Sort by SKU</option>
                      <option value="category">Sort by Category</option>
                      <option value="basePrice">Sort by Price</option>
                      <option value="stockQuantity">Sort by Stock</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Products Cards */}
              {loadingProducts ? (
                <div className="h-64 flex justify-center items-center bg-slate-900/50 rounded-2xl border border-slate-800">
                  <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
                </div>
              ) : products.length === 0 ? (
                <div className="h-64 flex flex-col justify-center items-center bg-slate-900/50 rounded-2xl border border-slate-800 p-6 text-center">
                  <Beaker className="w-12 h-12 text-slate-650 mb-2" />
                  <p className="text-slate-400 font-medium">No products found matching your queries.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {products.map((product) => {
                    const isOutOfStock = product.stockQuantity <= 0;
                    return (
                      <div
                        key={product.id}
                        className={`bg-slate-900 border rounded-2xl p-5 shadow-md flex flex-col justify-between hover:border-slate-700 transition-all group ${
                          selectedProduct?.id === product.id ? 'border-emerald-500' : 'border-slate-850'
                        }`}
                      >
                        <div>
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                              {product.sku}
                            </span>
                            <span className="text-xs font-semibold text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                              {product.category}
                            </span>
                          </div>
                          <h3 className="font-extrabold text-white text-base group-hover:text-emerald-400 transition-colors">
                            {product.name}
                          </h3>
                          <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                            {product.description || 'No description provided.'}
                          </p>
                        </div>

                        <div className="mt-4 pt-4 border-t border-slate-800/80 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-slate-500 block">Base Price</span>
                            <span className="text-sm font-extrabold text-emerald-400">
                              ₹{product.basePrice.toFixed(2)}
                              <span className="text-slate-400 font-medium text-xs">/{product.baseUnit}</span>
                            </span>
                          </div>

                          <div>
                            <span className="text-[10px] text-slate-500 block text-right">Stock Level</span>
                            <span
                              className={`text-xs font-bold ${
                                isOutOfStock ? 'text-rose-450' : 'text-emerald-500/80'
                              }`}
                            >
                              {isOutOfStock ? 'Out of stock' : `${product.stockQuantity} ${product.baseUnit}`}
                            </span>
                          </div>
                        </div>

                        <button
                          disabled={isOutOfStock}
                          onClick={() => setSelectedProduct(product)}
                          className="mt-4 w-full flex justify-center items-center gap-1.5 py-2 px-3 bg-slate-950 border border-slate-800 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 rounded-xl transition-all text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Configure Item
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-6">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                    className="p-2 border border-slate-800 rounded-xl bg-slate-900 text-slate-300 hover:bg-slate-850 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm text-slate-400 font-semibold">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(page + 1)}
                    className="p-2 border border-slate-800 rounded-xl bg-slate-900 text-slate-300 hover:bg-slate-850 disabled:opacity-40"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Quotation Workspace */}
            <div className="space-y-6">
              {/* Product Configuration Panel */}
              {selectedProduct && (
                <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 shadow-lg relative overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
                  
                  <h3 className="font-extrabold text-sm text-emerald-400 uppercase tracking-wider mb-3">
                    Configure Selected Item
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <p className="font-bold text-white text-base leading-tight">{selectedProduct.name}</p>
                      <p className="text-xs text-slate-500 mt-1">SKU: {selectedProduct.sku}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Select Unit</label>
                        <select
                          value={selectedUnit}
                          onChange={(e) => setSelectedUnit(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none"
                        >
                          {getValidUnits(selectedProduct.baseUnit).map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-xs text-slate-400 block mb-1">Quantity</label>
                        <input
                          type="number"
                          min="0.0001"
                          step="any"
                          value={inputQty}
                          onChange={(e) => setInputQty(parseFloat(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Calculated preview */}
                    <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-850 space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-550">Converted Quantity:</span>
                        <span className="text-slate-300 font-semibold">
                          {pricePreview.convertedQuantity.toFixed(2)} {selectedProduct.baseUnit}
                        </span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-550">Calculated Unit Price:</span>
                        <span className="text-slate-300 font-semibold">
                          ₹{pricePreview.unitPrice.toFixed(2)}/{selectedUnit}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm pt-2 border-t border-slate-900 font-bold">
                        <span className="text-emerald-400/80">Subtotal:</span>
                        <span className="text-emerald-400">₹{pricePreview.totalPrice.toFixed(2)}</span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedProduct(null)}
                        className="flex-1 py-2 px-3 border border-slate-850 rounded-xl hover:bg-slate-850 hover:text-white text-slate-400 transition-all text-xs font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={addToQuote}
                        disabled={inputQty <= 0}
                        className="flex-1 py-2 px-3 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-xl transition-all text-xs font-extrabold disabled:opacity-40"
                      >
                        Add to Quote
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Active Quotation Panel */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex flex-col min-h-[350px]">
                <div className="flex justify-between items-center pb-4 border-b border-slate-850">
                  <div className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-emerald-400" />
                    <h3 className="font-extrabold text-white text-sm">Active Quotation</h3>
                  </div>
                  <span className="text-xs bg-slate-950 border border-slate-800 rounded-full px-2.5 py-0.5 font-bold text-slate-400">
                    {quoteItems.length} items
                  </span>
                </div>

                {quoteItems.length === 0 ? (
                  <div className="flex-1 flex flex-col justify-center items-center text-center p-6 text-slate-500">
                    <Receipt className="w-12 h-12 text-slate-700 mb-2" />
                    <p className="text-xs font-semibold">Your workspace is empty.</p>
                    <p className="text-[10px] text-slate-550 mt-1 max-w-[200px]">
                      Select a chemical or equipment from the catalog to configure it.
                    </p>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col justify-between mt-4">
                    {/* Item list */}
                    <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
                      {quoteItems.map((item, index) => (
                        <div
                          key={`${item.productId}-${index}`}
                          className="flex justify-between items-center p-2.5 bg-slate-950/60 rounded-xl border border-slate-850/80 group"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold text-white text-xs truncate">{item.name}</p>
                            <p className="text-[10px] text-slate-500 flex gap-2 mt-0.5">
                              <span>
                                {item.quantity} {item.selectedUnit}
                              </span>
                              <span>•</span>
                              <span>₹{item.unitPrice.toFixed(2)}/{item.selectedUnit}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-xs font-bold text-slate-200">
                              ₹{item.totalPrice.toFixed(2)}
                            </span>
                            <button
                              onClick={() => removeFromQuote(index)}
                              className="text-slate-500 hover:text-rose-450 opacity-0 group-hover:opacity-100 transition-all p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Total & Action buttons */}
                    <div className="pt-4 border-t border-slate-850 mt-4 space-y-4">
                      <div className="flex justify-between items-baseline">
                        <span className="text-xs font-bold text-slate-400">Grand Total:</span>
                        <span className="text-xl font-black text-emerald-400">
                          ₹{quoteTotal.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={clearQuote}
                          disabled={actionLoading}
                          className="px-3 py-2.5 border border-slate-850 rounded-xl hover:bg-slate-850 hover:text-white text-slate-400 text-xs font-bold transition-all disabled:opacity-40"
                        >
                          Clear
                        </button>
                        <button
                          onClick={generateQuotation}
                          disabled={actionLoading}
                          className="flex-1 py-2.5 bg-slate-950 hover:bg-slate-850 border border-slate-850 hover:border-emerald-500 hover:text-emerald-400 text-slate-300 text-xs font-bold rounded-xl transition-all disabled:opacity-40"
                        >
                          Save Quote
                        </button>
                        <button
                          onClick={placeOrder}
                          disabled={actionLoading}
                          className="flex-1 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold rounded-xl transition-all disabled:opacity-40 shadow-lg shadow-emerald-400/10"
                        >
                          Place Order
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Quotation History Tab Content */}
        {activeTab === 'quotes' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4">Saved Quotation Records</h3>

            {loadingQuotes ? (
              <div className="h-48 flex justify-center items-center">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              </div>
            ) : savedQuotes.length === 0 ? (
              <div className="h-48 flex flex-col justify-center items-center text-center p-6 text-slate-550 border border-dashed border-slate-800 rounded-xl">
                <FileSpreadsheet className="w-10 h-10 mb-2 text-slate-700" />
                <p className="text-sm font-semibold">No quotations compiled yet.</p>
                <p className="text-xs text-slate-600 mt-0.5">Use the Product Catalog to generate a quotation.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Quote ID</th>
                      <th className="py-3 px-4">Date Created</th>
                      <th className="py-3 px-4">Items Summary</th>
                      <th className="py-3 px-4 text-right">Total Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/80">
                    {savedQuotes.map((quote) => (
                      <tr key={quote.id} className="hover:bg-slate-850/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                          #{quote.id.substring(0, 8)}
                        </td>
                        <td className="py-3.5 px-4">
                          {new Date(quote.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="max-w-[280px] space-y-1">
                            {quote.items?.map((item: any) => (
                              <div key={item.id} className="text-xs truncate">
                                <span className="font-extrabold text-slate-200">
                                  {item.quantity} {item.selectedUnit}
                                </span>{' '}
                                of {item.productName || 'Product'}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-white">
                          ₹{quote.totalAmount.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                              quote.status === 'CONVERTED'
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : 'bg-slate-950 border border-slate-800 text-slate-400'
                            }`}
                          >
                            {quote.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            disabled={quote.status === 'CONVERTED' || actionLoading}
                            onClick={() => convertQuoteToOrder(quote.id)}
                            className="px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg text-xs font-bold transition-all disabled:opacity-40 disabled:hover:scale-100 active:scale-95"
                          >
                            Convert to Order
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Order History Tab Content */}
        {activeTab === 'orders' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg">
            <h3 className="text-lg font-bold text-white mb-4">Your Order Log</h3>

            {loadingOrders ? (
              <div className="h-48 flex justify-center items-center">
                <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
              </div>
            ) : placedOrders.length === 0 ? (
              <div className="h-48 flex flex-col justify-center items-center text-center p-6 text-slate-550 border border-dashed border-slate-800 rounded-xl">
                <History className="w-10 h-10 mb-2 text-slate-700" />
                <p className="text-sm font-semibold">No orders logged.</p>
                <p className="text-xs text-slate-600 mt-0.5">Use the Product Catalog to buy items or convert quotes.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm text-slate-300">
                  <thead>
                    <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Date Placed</th>
                      <th className="py-3 px-4">Items</th>
                      <th className="py-3 px-4 text-right">Total Cost</th>
                      <th className="py-3 px-4">Order Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/80">
                    {placedOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-850/30 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-400">
                          #{order.id.substring(0, 8)}
                        </td>
                        <td className="py-3.5 px-4">
                          {new Date(order.createdAt).toLocaleDateString()}{' '}
                          <span className="text-[10px] text-slate-500">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="max-w-[280px] space-y-1">
                            {order.items?.map((item: any) => (
                              <div key={item.id} className="text-xs truncate">
                                <span className="font-extrabold text-slate-200">
                                  {item.quantity} {item.orderUnit}
                                </span>{' '}
                                of {item.productName || 'Product'}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-bold text-white">
                          ₹{order.totalAmount.toFixed(2)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              order.status === 'APPROVED'
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : order.status === 'CANCELLED'
                                ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400'
                                : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
