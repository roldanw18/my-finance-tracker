"use client";
import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { 
  PlusCircle, CreditCard, DollarSign, Smartphone, Wallet, 
  PieChart as ChartIcon, TrendingUp, ArrowUpCircle, ArrowDownCircle, X 
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell, Tooltip } from 'recharts';

// --- CONFIGURACIÓN SUPABASE ---
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function FinanceFlow() {
  const [showForm, setShowForm] = useState(false);
  const [movimientos, setMovimientos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Estados del Formulario
  const [concepto, setConcepto] = useState('');
  const [monto, setMonto] = useState('');
  const [tipoMov, setTipoMov] = useState('Gasto');
  const [tipoPago, setTipoPago] = useState('Efectivo');
  const [cuotas, setCuotas] = useState('1');

  // 1. Cargar Datos
  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    const { data } = await supabase
      .from('transacciones')
      .select('*')
      .order('fecha', { ascending: false });
    if (data) setMovimientos(data);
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
      fecha: new Date().toISOString().split('T')[0]
    };

    const { error } = await supabase.from('transacciones').insert([nuevaTransaccion]);
    if (!error) {
      setShowForm(false);
      setConcepto('');
      setMonto('');
      fetchData();
    }
  }

  // Lógica de totales
  const ingresos = movimientos.filter(m => m.tipo_movimiento === 'Ingreso').reduce((acc, m) => acc + m.monto, 0);
  const gastos = movimientos.filter(m => m.tipo_movimiento === 'Gasto').reduce((acc, m) => acc + m.monto, 0);
  const saldo = ingresos - gastos;

  // Datos para la gráfica (Agrupado por tipo de pago)
  const chartData = [
    { name: 'Nequi', value: movimientos.filter(m => m.tipo_pago === 'Nequi').reduce((acc, m) => acc + m.monto, 0) },
    { name: 'Efectivo', value: movimientos.filter(m => m.tipo_pago === 'Efectivo').reduce((acc, m) => acc + m.monto, 0) },
    { name: 'Bancolombia', value: movimientos.filter(m => m.tipo_pago === 'Bancolombia').reduce((acc, m) => acc + m.monto, 0) },
    { name: 'Tarjeta', value: movimientos.filter(m => m.tipo_pago === 'Tarjeta de Credito').reduce((acc, m) => acc + m.monto, 0) },
  ];

  const COLORS = ['#818cf8', '#34d399', '#fbbf24', '#f87171'];

  return (
    <div className="min-h-screen bg-[#F8FAFC] pb-24 font-sans text-slate-900">
      
      {/* HEADER DINÁMICO */}
      <header className="p-6 bg-white border-b border-slate-100 sticky top-0 z-20 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-black tracking-tight text-indigo-600 italic">FINANCE.FLOW</h1>
          <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Dashboard Personal</p>
        </div>
        <div className="bg-indigo-50 p-2 rounded-full text-indigo-600">
          <TrendingUp size={20} />
        </div>
      </header>

      <main className="p-4 max-w-md mx-auto space-y-6">
        
        {/* TARJETA DE SALDO PRINCIPAL */}
        <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-2xl relative overflow-hidden">
          <div className="relative z-10">
            <p className="text-slate-400 text-sm font-medium">Saldo disponible</p>
            <h2 className="text-4xl font-bold mt-2">${saldo.toLocaleString()}</h2>
            
            <div className="flex gap-4 mt-8">
              <div className="flex-1 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
                <ArrowUpCircle size={20} className="text-emerald-400 mb-1" />
                <p className="text-[10px] uppercase text-slate-300">Ingresos</p>
                <p className="text-sm font-bold text-emerald-400">+${ingresos.toLocaleString()}</p>
              </div>
              <div className="flex-1 bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
                <ArrowDownCircle size={20} className="text-rose-400 mb-1" />
                <p className="text-[10px] uppercase text-slate-300">Gastos</p>
                <p className="text-sm font-bold text-rose-400">-${gastos.toLocaleString()}</p>
              </div>
            </div>
          </div>
          {/* Círculo decorativo */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-600/20 rounded-full blur-3xl"></div>
        </div>

        {/* SECCIÓN DE GRÁFICA */}
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
          <h3 className="text-sm font-bold text-slate-400 uppercase mb-4 tracking-wider">Gasto por Categoría</h3>
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={10} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="value" radius={[10, 10, 10, 10]} barSize={40}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* LISTADO DE MOVIMIENTOS */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-1">
            <h3 className="font-bold text-lg text-slate-800">Actividad reciente</h3>
            <span className="text-xs text-indigo-600 font-bold">Ver todo</span>
          </div>

          <div className="space-y-3">
            {movimientos.map((m) => (
              <div key={m.id} className="bg-white p-4 rounded-2xl flex items-center justify-between border border-slate-100 shadow-sm">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${m.tipo_movimiento === 'Ingreso' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-600'}`}>
                    {m.tipo_pago === 'Tarjeta de Credito' ? <CreditCard size={20}/> : <Wallet size={20}/>}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{m.concepto}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                      {m.tipo_pago} {m.cuotas_totales > 1 && `• ${m.cuotas_totales} cuotas`}
                    </p>
                  </div>
                </div>
                <p className={`font-black ${m.tipo_movimiento === 'Ingreso' ? 'text-emerald-500' : 'text-slate-800'}`}>
                  {m.tipo_movimiento === 'Ingreso' ? '+' : '-'}${m.monto.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* BOTÓN FLOTANTE PRINCIPAL (Fácil acceso con el pulgar) */}
      <button 
        onClick={() => setShowForm(true)}
        className="fixed bottom-24 right-6 w-16 h-16 bg-indigo-600 text-white rounded-2xl shadow-2xl shadow-indigo-300 flex items-center justify-center active:scale-90 transition-transform z-30"
      >
        <PlusCircle size={32} />
      </button>

      {/* MODAL DEL FORMULARIO (Estilo iOS) */}
      {showForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] p-8 animate-in slide-in-from-bottom duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black">Nuevo Registro</h2>
              <button onClick={() => setShowForm(false)} className="bg-slate-100 p-2 rounded-full"><X size={20}/></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex bg-slate-100 p-1 rounded-2xl">
                <button type="button" onClick={() => setTipoMov('Gasto')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${tipoMov === 'Gasto' ? 'bg-white shadow-sm' : 'text-slate-400'}`}>GASTO</button>
                <button type="button" onClick={() => setTipoMov('Ingreso')} className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${tipoMov === 'Ingreso' ? 'bg-white shadow-sm' : 'text-slate-400'}`}>INGRESO</button>
              </div>

              <input required value={concepto} onChange={(e) => setConcepto(e.target.value)} type="text" placeholder="Concepto (ej: Mercadito)" className="w-full p-4 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-indigo-500" />
              
              <input required value={monto} onChange={(e) => setMonto(e.target.value)} type="number" placeholder="Monto $" className="w-full p-4 rounded-2xl bg-slate-50 border-none text-2xl font-bold" />

              <select value={tipoPago} onChange={(e) => setTipoPago(e.target.value)} className="w-full p-4 rounded-2xl bg-slate-50 border-none font-medium">
                <option value="Efectivo">💵 Efectivo</option>
                <option value="Nequi">📱 Nequi</option>
                <option value="Bancolombia">🏦 Bancolombia</option>
                <option value="Tarjeta de Credito">💳 Tarjeta de Crédito</option>
              </select>

              {tipoPago === 'Tarjeta de Credito' && (
                <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                  <label className="text-[10px] font-bold text-indigo-400 uppercase">Diferir a cuotas</label>
                  <input value={cuotas} onChange={(e) => setCuotas(e.target.value)} type="number" className="w-full bg-transparent border-none p-0 text-xl font-bold focus:ring-0" placeholder="1" />
                </div>
              )}

              <button type="submit" className="w-full py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 active:scale-95 transition-all">
                GUARDAR AHORA
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB BAR INFERIOR */}
      <nav className="fixed bottom-0 w-full bg-white/90 backdrop-blur-xl border-t border-slate-100 p-6 flex justify-around items-center z-40">
        <Wallet className="text-indigo-600" size={24} />
        <ChartIcon className="text-slate-300" size={24} />
        <div className="w-6"></div> {/* Espacio para el botón flotante si fuera central */}
        <Smartphone className="text-slate-300" size={24} />
        <div className="w-8 h-8 rounded-full bg-slate-200"></div>
      </nav>
    </div>
  );
}