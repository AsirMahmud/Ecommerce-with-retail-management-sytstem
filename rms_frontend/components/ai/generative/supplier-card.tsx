"use client";

import React from 'react';
import { Building2, Phone, Mail, MapPin, ArrowUpRight } from 'lucide-react';

interface SupplierPayload {
  id: number;
  company_name: string;
  contact_person: string;
  phone: string;
  email?: string;
  address?: string;
}

export function SupplierCard({ payload }: { payload: SupplierPayload }) {
  if (!payload) return null;

  return (
    <div className="w-full my-3 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 shadow-sm overflow-hidden backdrop-blur-xs">
      <div className="p-3.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Building2 className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-900 dark:text-zinc-100">{payload.company_name}</h4>
            <span className="text-[11px] text-slate-500">Contact: {payload.contact_person}</span>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
          Supplier #{payload.id}
        </span>
      </div>

      <div className="p-3.5 space-y-2 text-xs">
        <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-400">
          <Phone className="h-3.5 w-3.5 text-slate-400" />
          <span>Phone: <strong className="text-slate-900 dark:text-zinc-200">{payload.phone}</strong></span>
        </div>
        {payload.email && (
          <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-400">
            <Mail className="h-3.5 w-3.5 text-slate-400" />
            <span>Email: <strong className="text-slate-900 dark:text-zinc-200">{payload.email}</strong></span>
          </div>
        )}
        {payload.address && (
          <div className="flex items-center gap-2 text-slate-600 dark:text-zinc-400">
            <MapPin className="h-3.5 w-3.5 text-slate-400" />
            <span>Address: <strong className="text-slate-900 dark:text-zinc-200">{payload.address}</strong></span>
          </div>
        )}
      </div>

      <div className="px-3.5 py-2 bg-slate-50 dark:bg-zinc-800/60 border-t border-slate-100 dark:border-zinc-800 flex justify-between items-center text-[11px]">
        <span className="text-slate-500">Registered Vendor</span>
        <a
          href="/inventory/suppliers"
          className="inline-flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400 hover:underline"
        >
          <span>View Suppliers Directory</span>
          <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
