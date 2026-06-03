'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Header from '@/components/Header';
import {
  Loader2,
  DollarSign,
  ShoppingCart,
  Beaker,
  AlertTriangle,
  Users,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  UserCheck,
  ShieldCheck,
  FileText,
  Boxes
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';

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

interface Order {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items?: {
    id: string;
    productName: string;
    productSku: string;
    quantity: number;
    orderUnit: string;
    totalPrice: number;
  }[];
}

interface Quotation {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  totalAmount: number;
  status: string;
  createdAt: string;
  items?: {
    id: string;
    productName: string;
    productSku: string;
    quantity: number;
    selectedUnit: string;
    totalPrice: number;
  }[];
}

interface User {
  id: string;
  name: string | null;
  email: string;
  role: 'ADMIN' | 'USER';
  createdAt: string;
}

// Product Schema
const productFormSchema = z.object({
  sku: z.string().min(2, 'SKU must be at least 2 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional().nullable(),
  category: z.string().min(2, 'Category must be at least 2 characters'),
  baseUnit: z.enum(['g', 'mL', 'item']),
  basePrice: z.number().positive('Price must be greater than zero'),
  stockQuantity: z.number().nonnegative('Stock cannot be negative'),
});

type ProductFormData = z.infer<typeof productFormSchema>;

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Route protection
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/auth');
    } else if (status === 'authenticated' && session?.user?.role !== 'ADMIN') {
      router.push('/dashboard');
    }
  }, [status, session, router]);

  // Tab State: 'overview' | 'products' | 'orders' | 'quotes' | 'users'
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'quotes' | 'users'>('overview');

  // Database Data States
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [quotes, setQuotes] = useState<Quotation[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Overview Stats States
  const [stats, setStats] = useState({
    totalRevenue: 0,
    orderCount: 0,
    productCount: 0,
    lowStockCount: 0,
    userCount: 0,
  });

  // Modal / Form States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Loading States
  const [loadingData, setLoadingData] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Product React Hook Form
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setValue,
  } = useForm<ProductFormData>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      sku: '',
      name: '',
      description: '',
      category: '',
      baseUnit: 'g',
      basePrice: 1,
      stockQuantity: 100,
    },
  });

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback({ type: '', message: '' }), 4000);
  };

  // Fetch all admin data
  const loadAdminData = async () => {
    setLoadingData(true);
    try {
      const [resProd, resOrd, resQut, resUsr] = await Promise.all([
        fetch('/api/products?limit=100'),
        fetch('/api/orders'),
        fetch('/api/quotations'),
        fetch('/api/users'),
      ]);

      if (resProd.ok && resOrd.ok && resQut.ok && resUsr.ok) {
        const prodData = await resProd.json();
        const ordData = await resOrd.json();
        const qutData = await resQut.json();
        const usrData = await resUsr.json();

        setProducts(prodData.products);
        setOrders(ordData);
        setQuotes(qutData);
        setUsers(usrData);

        // Compute Overview stats
        const approvedOrders = ordData.filter((o: any) => o.status === 'APPROVED');
        const rev = approvedOrders.reduce((sum: number, o: any) => sum + o.totalAmount, 0);
        const lowStock = prodData.products.filter((p: any) => p.stockQuantity < 1000).length; // low stock: < 1000 base units (e.g. 1kg/1L/1000 items)

        setStats({
          totalRevenue: rev,
          orderCount: ordData.length,
          productCount: prodData.total,
          lowStockCount: lowStock,
          userCount: usrData.length,
        });
      }
    } catch (err) {
      console.error('Failed to load admin data', err);
      showFeedback('error', 'Failed to fetch admin dashboard records.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (status === 'authenticated' && session?.user?.role === 'ADMIN') {
      loadAdminData();
    }
  }, [status, session]);

  // Open create product modal
  const openCreateModal = () => {
    setEditingProduct(null);
    reset({
      sku: '',
      name: '',
      description: '',
      category: '',
      baseUnit: 'g',
      basePrice: 1,
      stockQuantity: 100,
    });
    setIsModalOpen(true);
  };

  // Open edit product modal
  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    reset({
      sku: product.sku,
      name: product.name,
      description: product.description || '',
      category: product.category,
      baseUnit: product.baseUnit as any,
      basePrice: product.basePrice,
      stockQuantity: product.stockQuantity,
    });
    setIsModalOpen(true);
  };

  // Submit product create/edit
  const onSubmitProduct = async (data: ProductFormData) => {
    setActionLoading(true);
    try {
      const url = editingProduct ? `/api/products/${editingProduct.id}` : '/api/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to submit product.');

      showFeedback('success', editingProduct ? 'Product updated successfully.' : 'Product created successfully.');
      setIsModalOpen(false);
      loadAdminData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Delete product
  const deleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/products/${id}`, { method: 'DELETE' });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to delete product.');

      showFeedback('success', 'Product deleted.');
      loadAdminData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Update order status
  const handleUpdateOrderStatus = async (orderId: string, newStatus: 'APPROVED' | 'CANCELLED') => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to update status.');

      showFeedback('success', `Order status updated to ${newStatus}.`);
      loadAdminData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Toggle user role
  const toggleUserRole = async (userId: string, currentRole: 'ADMIN' | 'USER') => {
    const nextRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
    if (!confirm(`Are you sure you want to change this user's role to ${nextRole}?`)) return;

    setActionLoading(true);
    try {
      const res = await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: nextRole }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to toggle user role.');

      showFeedback('success', `User role changed to ${nextRole}.`);
      loadAdminData();
    } catch (err: any) {
      showFeedback('error', err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (status === 'loading' || loadingData) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center">
        <Loader2 className="w-12 h-12 text-emerald-400 animate-spin mb-4" />
        <p className="text-slate-400 font-medium">Loading Chemstock Administrative panel...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
      <Header />

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 space-y-6">
        {/* Feedback alerts */}
        {feedback.message && (
          <div
            className={`flex items-center gap-3 p-4 border rounded-xl text-sm fixed bottom-5 right-5 z-50 shadow-2xl animate-bounce ${
              feedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/35 text-rose-450'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              <AlertTriangle className="w-5 h-5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        {/* Header Title */}
        <div className="flex justify-between items-center pb-4 border-b border-slate-900">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">Administrative Portal</h1>
            <p className="text-xs text-slate-500 mt-1">Manage inventories, track product catalogs, and audit order flows.</p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md shadow-emerald-400/10"
          >
            <Plus className="w-4 h-4" />
            New Product
          </button>
        </div>

        {/* Overview Stats Cards */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-16 h-16 bg-emerald-500/5 rounded-full blur-lg" />
              <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Approved Sales</span>
                <span className="text-lg font-black text-white">₹{stats.totalRevenue.toFixed(2)}</span>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden">
              <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 rounded-xl">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Orders</span>
                <span className="text-lg font-black text-white">{stats.orderCount}</span>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden">
              <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
                <Beaker className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Products Listed</span>
                <span className="text-lg font-black text-white">{stats.productCount}</span>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden">
              <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 text-rose-450 rounded-xl">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Low Stock Alert</span>
                <span className="text-lg font-black text-white">{stats.lowStockCount}</span>
              </div>
            </div>

            <div className="p-4 bg-slate-900 border border-slate-850 rounded-2xl flex items-center gap-4 shadow-sm relative overflow-hidden">
              <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Total Users</span>
                <span className="text-lg font-black text-white">{stats.userCount}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab Buttons */}
        <div className="flex border-b border-slate-900 gap-6">
          {(['overview', 'products', 'orders', 'quotes', 'users'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`pb-4 text-xs font-bold uppercase tracking-wider border-b-2 transition-all ${
                activeTab === tab
                  ? 'border-emerald-400 text-emerald-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Overview Tab Dashboard Layout */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Quick Low Stock Panel */}
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between pb-3 border-b border-slate-850 mb-4">
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <Boxes className="w-4 h-4 text-rose-450" />
                  Low Stock Inventory Items
                </h3>
                <span className="text-xs bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded text-rose-450 font-bold">
                  Attention Required
                </span>
              </div>

              {products.filter((p) => p.stockQuantity < 1000).length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  All listed products are well-stocked!
                </div>
              ) : (
                <div className="space-y-3">
                  {products
                    .filter((p) => p.stockQuantity < 1000)
                    .slice(0, 5)
                    .map((prod) => (
                      <div
                        key={prod.id}
                        className="flex justify-between items-center p-3 bg-slate-950 border border-slate-85 shadow-sm rounded-xl"
                      >
                        <div>
                          <p className="text-xs font-bold text-white leading-tight">{prod.name}</p>
                          <p className="text-[10px] text-slate-550 mt-1">SKU: {prod.sku} • {prod.category}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-rose-450">
                            {prod.stockQuantity.toFixed(2)} {prod.baseUnit}
                          </span>
                          <span className="text-[9px] text-slate-500 block">Remaining</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Quick Orders Panel */}
            <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
              <div className="flex items-center justify-between pb-3 border-b border-slate-850 mb-4">
                <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-emerald-450" />
                  Recent Pending Orders
                </h3>
                <button
                  onClick={() => setActiveTab('orders')}
                  className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold"
                >
                  View All
                </button>
              </div>

              {orders.filter((o) => o.status === 'PENDING').length === 0 ? (
                <div className="py-8 text-center text-slate-500 text-xs">
                  No orders currently pending approval.
                </div>
              ) : (
                <div className="space-y-3">
                  {orders
                    .filter((o) => o.status === 'PENDING')
                    .slice(0, 5)
                    .map((order) => (
                      <div
                        key={order.id}
                        className="flex justify-between items-center p-3 bg-slate-950 border border-slate-85 shadow-sm rounded-xl"
                      >
                        <div>
                          <p className="text-xs font-bold text-slate-300">Order #{order.id.substring(0, 8)}</p>
                          <p className="text-[10px] text-slate-500 mt-1">By: {order.userName || order.userEmail}</p>
                        </div>
                        <div className="text-right flex items-center gap-4">
                          <div>
                            <span className="text-xs font-bold text-white block">₹{order.totalAmount.toFixed(2)}</span>
                            <span className="text-[9px] text-slate-550 block">Amount</span>
                          </div>
                          <div className="flex gap-1.5">
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'APPROVED')}
                              className="p-1 bg-emerald-500/10 hover:bg-emerald-500/25 border border-emerald-500/25 text-emerald-400 rounded-lg transition-all"
                              title="Approve Order"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                              className="p-1 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 text-rose-450 rounded-lg transition-all"
                              title="Cancel Order"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Products CRUD Tab */}
        {activeTab === 'products' && (
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-350">
                <thead>
                  <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Base Unit</th>
                    <th className="py-3 px-4 text-right">Price per Base Unit</th>
                    <th className="py-3 px-4 text-right">Stock Quantity</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/80">
                  {products.map((prod) => (
                    <tr key={prod.id} className="hover:bg-slate-850/30 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs font-bold text-slate-450">{prod.sku}</td>
                      <td className="py-3.5 px-4 font-extrabold text-white">{prod.name}</td>
                      <td className="py-3.5 px-4 text-xs font-semibold text-slate-400">{prod.category}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-400">{prod.baseUnit}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-white">₹{prod.basePrice.toFixed(2)}</td>
                      <td className="py-3.5 px-4 text-right font-extrabold text-white">
                        {prod.stockQuantity.toFixed(2)} {prod.baseUnit}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => openEditModal(prod)}
                            className="p-1.5 border border-slate-800 hover:border-emerald-500 hover:text-emerald-400 text-slate-450 rounded-lg transition-all"
                            title="Edit"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => deleteProduct(prod.id)}
                            className="p-1.5 border border-slate-800 hover:border-rose-500 hover:text-rose-455 text-slate-455 rounded-lg transition-all"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Orders Log Tab */}
        {activeTab === 'orders' && (
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
            {orders.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">No orders logged in system.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-350">
                  <thead>
                    <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Order ID</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Placed By</th>
                      <th className="py-3 px-4">Items Breakdown</th>
                      <th className="py-3 px-4 text-right">Total Price</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/80">
                    {orders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-850/30 transition-colors">
                        <td className="py-4 px-4 font-mono text-xs text-slate-400">#{order.id.substring(0, 8)}</td>
                        <td className="py-4 px-4 text-xs">
                          {new Date(order.createdAt).toLocaleDateString()}{' '}
                          <span className="text-[10px] text-slate-550 block">
                            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-xs">
                            <span className="font-bold text-white block">{order.userName || 'No Name'}</span>
                            <span className="text-slate-500 block">{order.userEmail}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="space-y-1">
                            {order.items?.map((item) => (
                              <div key={item.id} className="text-xs truncate">
                                <span className="font-extrabold text-slate-200">
                                  {item.quantity} {item.orderUnit}
                                </span>{' '}
                                of {item.productName}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-black text-white">₹{order.totalAmount.toFixed(2)}</td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded text-[10px] font-extrabold ${
                              order.status === 'APPROVED'
                                ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                                : order.status === 'CANCELLED'
                                ? 'bg-rose-500/10 border border-rose-500/20 text-rose-450'
                                : 'bg-amber-500/10 border border-amber-500/20 text-amber-400'
                            }`}
                          >
                            {order.status}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          {order.status === 'PENDING' && (
                            <div className="flex gap-2 justify-end">
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, 'APPROVED')}
                                className="px-2.5 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-lg text-xs font-bold transition-all shadow-sm"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                                className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 text-rose-400 rounded-lg text-xs font-bold transition-all"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                          {order.status === 'APPROVED' && (
                            <button
                              onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                              className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500/25 border border-rose-500/25 text-rose-400 rounded-lg text-xs font-bold transition-all"
                            >
                              Cancel Order
                            </button>
                          )}
                          {order.status === 'CANCELLED' && (
                            <span className="text-xs text-slate-500">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Quotations History Tab */}
        {activeTab === 'quotes' && (
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
            {quotes.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-sm">No quotations generated yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-355">
                  <thead>
                    <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Quote ID</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Created By</th>
                      <th className="py-3 px-4">Items Summary</th>
                      <th className="py-3 px-4 text-right">Total Price</th>
                      <th className="py-3 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-850/80">
                    {quotes.map((quote) => (
                      <tr key={quote.id} className="hover:bg-slate-850/30 transition-colors">
                        <td className="py-4 px-4 font-mono text-xs text-slate-400">#{quote.id.substring(0, 8)}</td>
                        <td className="py-4 px-4 text-xs">{new Date(quote.createdAt).toLocaleDateString()}</td>
                        <td className="py-4 px-4">
                          <div className="text-xs">
                            <span className="font-bold text-white block">{quote.userName || 'No Name'}</span>
                            <span className="text-slate-500 block">{quote.userEmail}</span>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="space-y-1">
                            {quote.items?.map((item) => (
                              <div key={item.id} className="text-xs truncate">
                                <span className="font-extrabold text-slate-200">
                                  {item.quantity} {item.selectedUnit}
                                </span>{' '}
                                of {item.productName}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-right font-bold text-white">₹{quote.totalAmount.toFixed(2)}</td>
                        <td className="py-4 px-4">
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* User Management Tab */}
        {activeTab === 'users' && (
          <div className="bg-slate-900 border border-slate-850 rounded-2xl p-5 shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-350">
                <thead>
                  <tr className="border-b border-slate-850 text-xs font-bold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">User Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Join Date</th>
                    <th className="py-3 px-4">System Role</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850/80">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-850/30 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-white">{u.name || 'No Name'}</td>
                      <td className="py-3.5 px-4 text-slate-405">{u.email}</td>
                      <td className="py-3.5 px-4 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
                            u.role === 'ADMIN'
                              ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                              : 'bg-slate-950 border border-slate-800 text-slate-400'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          disabled={u.id === session?.user?.id || actionLoading}
                          onClick={() => toggleUserRole(u.id, u.role)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-950 hover:bg-slate-850 border border-slate-800 hover:border-emerald-500 text-slate-300 hover:text-emerald-400 rounded-lg text-xs font-bold transition-all disabled:opacity-40"
                          title="Toggle Admin/User Role"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          Toggle Role
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* CREATE & EDIT PRODUCT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex justify-center items-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl p-6 relative">
            <h3 className="text-lg font-extrabold text-white mb-4">
              {editingProduct ? 'Edit Chemical / Equipment Product' : 'Register New Inventory Product'}
            </h3>

            <form onSubmit={handleSubmit(onSubmitProduct)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">SKU Code</label>
                  <input
                    type="text"
                    {...register('sku')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. CHEM-ETH-1L"
                  />
                  {errors.sku && <p className="text-rose-400 text-[10px] mt-1">{errors.sku.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Product Name</label>
                  <input
                    type="text"
                    {...register('name')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Ethanol (Absolute)"
                  />
                  {errors.name && <p className="text-rose-400 text-[10px] mt-1">{errors.name.message}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Description (Optional)</label>
                <textarea
                  {...register('description')}
                  rows={2}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500 resize-none"
                  placeholder="e.g. High-purity solvent for analytical applications."
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Category</label>
                  <input
                    type="text"
                    {...register('category')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Solvents"
                  />
                  {errors.category && <p className="text-rose-400 text-[10px] mt-1">{errors.category.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Base Unit</label>
                  <select
                    {...register('baseUnit')}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="g">grams (g)</option>
                    <option value="mL">milliliters (mL)</option>
                    <option value="item">items (item)</option>
                  </select>
                  {errors.baseUnit && <p className="text-rose-400 text-[10px] mt-1">{errors.baseUnit.message}</p>}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-400 block mb-1">Stock Quantity</label>
                  <input
                    type="number"
                    step="any"
                    {...register('stockQuantity', { valueAsNumber: true })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                  />
                  {errors.stockQuantity && <p className="text-rose-400 text-[10px] mt-1">{errors.stockQuantity.message}</p>}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 block mb-1">Price per Base Unit (₹)</label>
                <input
                  type="number"
                  step="any"
                  {...register('basePrice', { valueAsNumber: true })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-sm text-slate-200 focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. 0.5 for ₹500/kg"
                />
                {errors.basePrice && <p className="text-rose-400 text-[10px] mt-1">{errors.basePrice.message}</p>}
                <p className="text-[10px] text-slate-500 mt-1">
                  * For &apos;g&apos;, price is per gram. For &apos;mL&apos;, price is per mL. For &apos;item&apos;, price is per item.
                </p>
              </div>

              <div className="flex gap-3 pt-4 border-t border-slate-850">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={actionLoading}
                  className="flex-1 py-2.5 border border-slate-800 hover:bg-slate-850 hover:text-white text-slate-400 rounded-xl text-xs font-bold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="flex-1 py-2.5 bg-emerald-400 hover:bg-emerald-300 text-slate-950 rounded-xl text-xs font-extrabold transition-all disabled:opacity-40"
                >
                  {actionLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Save Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
