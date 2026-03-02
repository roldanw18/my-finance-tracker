'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  Plus, 
  Wallet, 
  ArrowUpCircle, 
  ArrowDownCircle, 
  CreditCard, 
  Smartphone, 
  Calendar as CalendarIcon,
  X,
  Loader2,
  TrendingUp,
  LayoutGrid
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';

// --- CONFIGURACIÓN SUPABASE ---
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const PAYMENT_METHODS = ['Tarjeta de Credito', 'Efectivo', 'Nequi', 'Bancolombia'];

export default function FinanceFlow() {
  // Estados de la App
  const [showForm, setShowForm] = useState(false);
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentMonth, setCurrentMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM

  // Estados del Formulario
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [tipoMov, setTipoMov] = useState('Gasto');
  const [tipoPago, setTipoPago] = useState('Efectivo');
  const [cuotas, setCuotas] = useState('1');
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);

  // 1. Cargar Datos con Filtro de Fecha
  useEffect(() => {
    fetchData();
  }, [currentMonth]);

  async function fetchData() {
    setLoading(true);
    const startOfMonth = `${currentMonth}-01`;
    const endOfMonth = `${currentMonth}-31`;

    const { data, error } = await supabase
      .from('transacciones')
      .select('*')
      .gte('fecha', startOfMonth)
      .lte('fecha', endOfMonth)
      .order('fecha', { ascending: false });

    if (!error) setMovimientos(data || []);
    setLoading(false);
  }

  // 2. Guardar Datos
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const nuevaTransaccion = {
      concepto,
      monto: parseFloat(monto),
      tipo_movimiento: tipoMov,
      tipo_pago: tipoPago,
      cuotas_totales: tipoPago === 'Tarjeta de Credito' ? parseInt(cuotas) : 1,
      fecha: fecha
    };

    const { error } = await supabase.from('transacciones').insert([nuevaTransaccion]);
    if (!error) {
      setShowForm(false);
      setConcepto('');
      setMonto('');
      setCuotas('1');
      fetchData();
    }
  }

  // 3. Cálculos dinámicos (Memoized para rendimiento)
  const stats = useMemo(() => {
    return movimientos.reduce((acc, m) => {
      if (m.tipo_movimiento === 'Ingreso') acc.ingresos += m.monto;
      else acc.gastos += m.monto;
      acc.saldo = acc.ingresos - acc.gastos;
      return acc;
    }, { ingresos: 0, gastos: 0, saldo: 0 });
  }, [movimientos]);

  // 4. Datos para Gráfica Horizontal (Solo Gastos por Tipo de Pago)
  const chartData = useMemo(() => {
    return PAYMENT_METHODS.map(method => ({
      name: method,
      value: movimientos
        .filter(m => m.tipo_pago === method && m.tipo_movimiento === 'Gasto')
        .reduce((acc, m) => acc + m.monto, 0)
    })).filter(item => item.value > 0);
  }, [movimientos]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-32">
      
      {/* HEADER TIPO IOS */}
      <header className="p-6 pt-12 bg-white/80 backdrop-blur-md sticky top-0 z-30 border-b border-slate-100 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black italic tracking-tighter text-indigo-600">FINANCE.FLOW</h1>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Dashboard Elite</p>
        </div>
        <div className="bg-slate-100 px-3 py-2 rounded-2xl flex items-center gap-2 border border-slate-200 shadow-inner">
          <CalendarIcon size={14} className="text-indigo-600" />
          <input 
            type="month" 
            value={currentMonth} 
            onChange={(e) => setCurrentMonth(e.target.value)}
            className="bg-transparent font-bold text-xs focus:outline-none"
          />
        </div>
      </header>

      <main className="p-5 max-w-md mx-auto space-y-6">
        
        {/* TARJETA DE SALDO (GLASSMORPHISM) */}
        <section className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden transition-all active:scale-[0.98]">
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-600/30 rounded-full blur-[60px]"></div>
          <div className="relative z-10">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Balance Mensual</p>
            <h2 className="text-4xl font-black mt-2 tracking-tight">${stats.saldo.toLocaleString()}</h2>
            
            <div className="grid grid-cols-2 gap-4 mt-8">
              <div className="bg-white/5 backdrop-blur-xl p-4 rounded-3xl border border-white/10">
                <div className="bg-emerald-500/20 w-8 h-8 rounded-full flex items-center justify-center mb-2">
                   <ArrowUpCircle size={18} className="text-emerald-400" />
                </div>
                <p className="text-[10px] uppercase font-black text-slate-400">Ingresos</p>
                <p className="text-md font-bold text-emerald-400">+${stats.ingresos.toLocaleString()}</p>
              </div>
              <div className="bg-white/5 backdrop-blur-xl p-4 rounded-3xl border border-white/10">
                <div className="bg-rose-500/20 w-8 h-8 rounded-full flex items-center justify-center mb-2">
                  <ArrowDownCircle size={18} className="text-rose-400" />
                </div>
                <p className="text-[10px] uppercase font-black text-slate-400">Gastos</p>
                <p className="text-md font-bold text-rose-400">-${stats.gastos.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </section>

        {/* GRÁFICA DE BARRAS HORIZONTALES */}
        <section className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
          <h3 className="text-xs font-black text-slate-400 uppercase mb-6 tracking-widest flex items-center gap-2">
            <TrendingUp size={14} className="text-indigo-600"/> Gastos por pago
          </h3>
          <div className="h-48 w-full">
            {loading ? (
              <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin text-indigo-200" /></div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: -20 }}>
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 700, fill: '#64748b'}} width={100} />
                  <Tooltip cursor={{fill: 'transparent'}} content={({active, payload}) => {
                    if (active && payload) return <div className="bg-slate-800 text-white p-2 rounded-xl text-[10px] font-black">${payload[0].value}</div>
                    return null;
                  }}/>
                  <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={18}>
                    {chartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#4F46E5' : '#818CF8'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs italic">No hay gastos este mes</div>
            )}
          </div>
        </section>

        {/* LISTADO DE ACTIVIDAD */}
        <section className="space-y-4">
          <div className="flex justify-between items-center px-2">
            <h3 className="font-black text-lg tracking-tight">Actividad</h3>
            <LayoutGrid size={18} className="text-slate-300" />
          </div>

          <div className="space-y-3">
            {movimientos.map((m) => (
              <div key={m.id} className="bg-white p-5 rounded-[2rem] flex items-center justify-between border border-slate-100 shadow-sm active:scale-95 transition-all">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-2xl ${m.tipo_movimiento === 'Ingreso' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-600'}`}>
                    {m.tipo_pago === 'Tarjeta de Credito' ? <CreditCard size={20}/> : <Wallet size={20}/>}
                  </div>
                  <div>
                    <p className="font-black text-slate-800 text-sm">{m.concepto}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                      {m.tipo_pago} {m.cuotas_totales > 1 && `• ${m.cuotas_totales} ctas`}
                    </p>
                  </div>
                </div>
                <p className={`font-black text-md ${m.tipo_movimiento === 'Ingreso' ? 'text-emerald-500' : 'text-slate-800'}`}>
                  {m.tipo_movimiento === 'Ingreso' ? '+' : '-'}${m.monto.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* BOTÓN FLOTANTE (FAB) */}
      <button 
        onClick={() => setShowForm(true)}
        className="fixed bottom-28 right-8 w-16 h-16 bg-indigo-600 text-white rounded-[1.8rem] shadow-2xl shadow-indigo-300 flex items-center justify-center active:scale-90 transition-all z-40 border-4 border-white"
      >
        <Plus size={32} strokeWidth={3} />
      </button>

      {/* MODAL IOS STYLE */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="absolute inset-0" onClick={() => setShowForm(false)} />
          <div className="bg-white w-full max-w-md rounded-t-[3rem] sm:rounded-[3rem] p-10 animate-in slide-in-from-bottom duration-500 relative">
            <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-8" />
            
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-black italic tracking-tighter uppercase">Nuevo Registro</h2>
              <button onClick={() => setShowForm(false)} className="bg-slate-100 p-2 rounded-full"><X size={20}/></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="flex bg-slate-100 p-1 rounded-2xl">
                {['Gasto', 'Ingreso'].map((t) => (
                  <button key={t} type="button" onClick={() => setTipoMov(t)} className={`flex-1 py-3 rounded-xl text-xs font-black transition-all ${tipoMov === t ? 'bg-white shadow-md text-indigo-600' : 'text-slate-400'}`}>{t.toUpperCase()}</button>
                ))}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">¿En qué gastaste?</label>
                <input required value={concepto} onChange={(e) => setConcepto(e.target.value)} type="text" placeholder="Ej. Sushi Night" className="w-full p-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:border-indigo-500 outline-none font-bold" />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">Monto</label>
                  <input required value={monto} onChange={(e) => setMonto(e.target.value)} type="number" placeholder="0" className="w-full p-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:border-indigo-500 outline-none text-xl font-black text-indigo-600" />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">Fecha</label>
                  <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-full p-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:border-indigo-500 outline-none font-bold text-sm" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase ml-4 tracking-widest">Método de Pago</label>
                <select value={tipoPago} onChange={(e) => setTipoPago(e.target.value)} className="w-full p-5 rounded-2xl bg-slate-50 border-2 border-slate-50 focus:border-indigo-500 outline-none font-bold appearance-none">
                  <option value="Efectivo">💵 Efectivo</option>
                  <option value="Nequi">📱 Nequi</option>
                  <option value="Bancolombia">🏦 Bancolombia</option>
                  <option value="Tarjeta de Credito">💳 Tarjeta de Crédito</option>
                </select>
              </div>

              {tipoPago === 'Tarjeta de Credito' && (
                <div className="p-5 bg-indigo-50 rounded-[2rem] border-2 border-indigo-100 animate-in zoom-in duration-300">
                  <label className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Número de cuotas</label>
                  <input value={cuotas} onChange={(e) => setCuotas(e.target.value)} type="number" className="w-full bg-transparent border-none p-0 text-2xl font-black focus:ring-0 text-indigo-600" />
                </div>
              )}

              <button type="submit" className="w-full py-6 bg-indigo-600 text-white font-black rounded-[2rem] shadow-2xl shadow-indigo-200 active:scale-95 transition-all uppercase tracking-[0.2em] text-sm mt-4">
                Confirmar Registro
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB BAR */}
      <nav className="fixed bottom-0 w-full bg-white/80 backdrop-blur-2xl border-t border-slate-100 p-8 flex justify-around items-center z-40">
        <Wallet className="text-indigo-600" size={24} strokeWidth={2.5} />
        <LayoutGrid className="text-slate-300" size={24} />
        <div className="w-8 h-8 rounded-full bg-slate-200 animate-pulse"></div>
      </nav>
    </div>
  );
}