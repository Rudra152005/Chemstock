'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Loader2, Beaker, Calculator, ShoppingCart, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { getValidUnits, calculateTotalPrice } from '@/lib/utils/unitConverter';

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

export default function ProductDetailPage() {
  const router = useRouter();
  const routeParams = useParams();
  const id = routeParams?.id as string;
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Calculator State
  const [qty, setQty] = useState(1);
  const [unit, setUnit] = useState('');

  useEffect(() => {
    if (!id) return;
    const fetchProduct = async () => {
      try {
        const res = await fetch(`/api/products?limit=100`);
        if (res.ok) {
          const data = await res.json();
          const found = data.products.find((p: Product) => p.id === id);
          if (found) {
            setProduct(found);
            const units = getValidUnits(found.baseUnit);
            setUnit(units[0] || found.baseUnit);
          } else {
            setError('Product not found in inventory.');
          }
        } else {
          setError('Failed to query products database.');
        }
      } catch (err) {
        setError('Error fetching product data.');
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  if (loading || !id) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center">
        <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Fetching product parameters...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
        <Header />
        <main className="flex-1 max-w-lg w-full mx-auto p-6 flex flex-col justify-center text-center items-center">
          <Beaker className="w-12 h-12 text-rose-500 mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Error Loading Product</h2>
          <p className="text-sm text-slate-400 mb-6">{error || 'Unknown error'}</p>
          <Link href="/dashboard" className="px-5 py-2.5 bg-slate-900 border border-slate-800 text-slate-300 font-semibold rounded-xl text-sm hover:bg-slate-850">
            Return to Catalog
          </Link>
        </main>
      </div>
    );
  }

  // Calculate pricing preview
  let priceCalc = { convertedQuantity: 0, unitPrice: 0, totalPrice: 0 };
  try {
    priceCalc = calculateTotalPrice(product.basePrice, product.baseUnit, qty, unit);
  } catch (e) {
    // Incompatible units
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto p-4 md:p-6 space-y-6">
        <div>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-450 hover:text-emerald-450 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Catalog
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left Panel: Specifications */}
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-xl pointer-events-none" />
            
            <div className="mb-4">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                {product.sku}
              </span>
              <span className="ml-2 text-xs font-semibold text-slate-400 bg-slate-800 px-2.5 py-0.5 rounded-full">
                {product.category}
              </span>
            </div>

            <h2 className="text-2xl font-black text-white mb-3">{product.name}</h2>
            
            <p className="text-sm text-slate-450 leading-relaxed mb-6">
              {product.description || 'No descriptive information entered for this inventory product.'}
            </p>

            <div className="border-t border-slate-800 pt-5 grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-slate-500 block">Base Price</span>
                <span className="text-lg font-black text-emerald-400">
                  ₹{product.basePrice.toFixed(2)}
                  <span className="text-slate-400 font-medium text-sm">/{product.baseUnit}</span>
                </span>
              </div>

              <div>
                <span className="text-xs text-slate-500 block">Stock Available</span>
                <span className="text-lg font-black text-white">
                  {product.stockQuantity.toFixed(2)} {product.baseUnit}
                </span>
              </div>
            </div>
          </div>

          {/* Right Panel: Interactive Conversion Calculator */}
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 shadow-md flex flex-col justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-emerald-400 uppercase tracking-wider flex items-center gap-2 mb-4">
                <Calculator className="w-4 h-4" />
                High-Precision Conversion Calculator
              </h3>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Target Unit</label>
                    <select
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                    >
                      {getValidUnits(product.baseUnit).map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs text-slate-400 block mb-1">Enter Quantity</label>
                    <input
                      type="number"
                      min="0.0001"
                      step="any"
                      value={qty}
                      onChange={(e) => setQty(parseFloat(e.target.value) || 0)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-850 space-y-2">
                  <div className="flex justify-between text-xs items-center">
                    <span className="text-slate-500 flex items-center gap-1">
                      <RefreshCw className="w-3 h-3" />
                      Converted Quantity
                    </span>
                    <span className="text-slate-350 font-bold">
                      {priceCalc.convertedQuantity.toFixed(2)} {product.baseUnit}
                    </span>
                  </div>

                  <div className="flex justify-between text-xs items-center">
                    <span className="text-slate-500">Unit Price at Target Unit</span>
                    <span className="text-slate-350 font-bold">
                      ₹{priceCalc.unitPrice.toFixed(2)}/{unit}
                    </span>
                  </div>

                  <div className="pt-2 border-t border-slate-900 flex justify-between text-base font-bold items-center">
                    <span className="text-emerald-400/80">Calculated Subtotal</span>
                    <span className="text-emerald-400 text-lg">₹{priceCalc.totalPrice.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                // Return to catalog and select
                router.push('/dashboard');
              }}
              className="mt-6 w-full flex justify-center items-center gap-2 py-3 px-4 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-md shadow-emerald-400/10"
            >
              <ShoppingCart className="w-4 h-4" />
              Configure in Workspace
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
