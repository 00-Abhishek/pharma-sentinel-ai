import React, { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RotateCcw, Save } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppDispatch, useAppSelector } from '../redux/hooks';
import { createComplaint, resetDraftForm } from '../redux/complaintSlice';
import { Card } from './Card';
import { FormSection } from './FormSection';
import { InputField } from './InputField';
import { DateField } from './DateField';
import { StatusBadge } from './StatusBadge';

const complaintSchema = z.object({
  complaint_source: z.string().optional(),
  customer_name: z.string().optional(),
  product_name: z.string().min(1, 'Product name is required'),
  product_strength: z.string().optional(),
  batch_number: z.string().min(1, 'Batch/Lot number is required'),
  manufacturing_date: z.string().optional(),
  expiration_date: z.string().optional(),
  quantity_affected: z.string().optional(),
  defect_category: z.string().min(1, 'Complaint type is required'),
  event_date: z.string().optional(),
  description: z.string().min(1, 'Detailed description is required'),
  severity: z.string().default('MAJOR'),
  priority: z.string().default('P3_MEDIUM'),
});

type FormData = z.infer<typeof complaintSchema>;

export const ComplaintForm: React.FC = () => {
  const dispatch = useAppDispatch();
  const { draftFormData, isSaving } = useAppSelector((state) => state.complaint);
  const [highlightedFields, setHighlightedFields] = useState<Record<string, boolean>>({});
  // Track last extraction to avoid re-applying same data on unrelated Redux updates
  const lastAppliedRef = useRef<string>('');

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      complaint_source: '',
      customer_name: '',
      product_name: '',
      product_strength: '',
      batch_number: '',
      manufacturing_date: '',
      expiration_date: '',
      quantity_affected: '',
      defect_category: '',
      event_date: '',
      description: '',
      severity: 'MAJOR',
      priority: 'P3_MEDIUM',
    },
  });

  useEffect(() => {
    // Build a fingerprint of the extracted data to detect actual new extraction
    const fingerprint = [
      draftFormData.product_name,
      draftFormData.batch_number,
      draftFormData.customer_name,
      draftFormData.description,
    ].join('||');

    // Only update form if the extracted data actually changed
    if (fingerprint === lastAppliedRef.current) return;
    lastAppliedRef.current = fingerprint;

    // Use setValue() instead of reset() — setValue updates live mounted inputs immediately
    const fields: Array<[keyof FormData, string]> = [
      ['complaint_source', draftFormData.complaint_source || (draftFormData as any).customer_type || ''],
      ['customer_name',    draftFormData.customer_name || ''],
      ['product_name',     draftFormData.product_name || ''],
      ['product_strength', draftFormData.product_strength || (draftFormData as any).dosage_form || ''],
      ['batch_number',     draftFormData.batch_number || ''],
      ['manufacturing_date', draftFormData.manufacturing_date || ''],
      ['expiration_date',  draftFormData.expiration_date || ''],
      ['quantity_affected', draftFormData.quantity_affected || ''],
      ['defect_category',  draftFormData.defect_category || ''],
      ['event_date',       draftFormData.event_date || ''],
      ['description',      draftFormData.description || ''],
      ['severity',         draftFormData.severity || 'MAJOR'],
      ['priority',         draftFormData.priority || 'P3_MEDIUM'],
    ];

    fields.forEach(([name, value]) => {
      setValue(name, value, { shouldDirty: false, shouldValidate: false });
    });

    // Trigger highlight animation when meaningful data was extracted
    if (draftFormData.product_name || draftFormData.batch_number || draftFormData.customer_name) {
      console.log('========== [STAGE 7 - FORM UPDATE] ==========', draftFormData);
      setHighlightedFields({
        complaint_source: true,
        customer_name: true,
        product_name: true,
        product_strength: true,
        batch_number: true,
        manufacturing_date: true,
        expiration_date: true,
        quantity_affected: true,
        defect_category: true,
        event_date: true,
        description: true,
      });
      const timer = setTimeout(() => setHighlightedFields({}), 2500);
      return () => clearTimeout(timer);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftFormData]);

  const handleResetForm = () => {
    reset({
      complaint_source: '',
      customer_name: '',
      product_name: '',
      product_strength: '',
      batch_number: '',
      manufacturing_date: '',
      expiration_date: '',
      quantity_affected: '',
      defect_category: '',
      event_date: '',
      description: '',
      severity: 'MAJOR',
      priority: 'P3_MEDIUM',
    });
    dispatch(resetDraftForm());
  };

  const onSubmit = async (data: FormData) => {
    await dispatch(
      createComplaint({
        product_name: data.product_name,
        batch_number: data.batch_number,
        defect_category: data.defect_category,
        description: data.description,
        customer_name: data.customer_name,
        customer_type: data.complaint_source,
        dosage_form: data.product_strength,
        expiration_date: data.expiration_date,
        severity: data.severity,
        priority: data.priority,
      } as any)
    );
  };

  return (
    <Card>
      {/* Header */}
      <div className="flex items-start justify-between pb-5 border-b border-slate-100 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">Log Customer Complaint</h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">API & FDF Quality Assurance Module</p>
        </div>
        <StatusBadge variant="golden">Pending Triage</StatusBadge>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* SECTION 1: Origin & Customer Details */}
        <FormSection number="1" title="ORIGIN & CUSTOMER DETAILS">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Complaint Source"
              placeholder="Awaiting AI extraction..."
              {...register('complaint_source')}
            />
            <InputField
              label="Customer Name"
              placeholder="Awaiting AI extraction..."
              isHighlighted={highlightedFields.customer_name}
              {...register('customer_name')}
            />
          </div>
        </FormSection>

        {/* SECTION 2: Product & Batch Identification */}
        <FormSection number="2" title="PRODUCT & BATCH IDENTIFICATION">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Product Name"
              placeholder="Awaiting AI extraction..."
              error={errors.product_name?.message}
              isHighlighted={highlightedFields.product_name}
              {...register('product_name')}
            />
            <InputField
              label="Product Strength / Grade"
              placeholder="Awaiting AI extraction..."
              {...register('product_strength')}
            />
            <InputField
              label="Batch / Lot Number"
              placeholder="Awaiting AI extraction..."
              error={errors.batch_number?.message}
              isHighlighted={highlightedFields.batch_number}
              {...register('batch_number')}
            />
            <DateField
              label="Manufacturing Date"
              placeholder="Awaiting AI extraction..."
              {...register('manufacturing_date')}
            />
            <DateField
              label="Expiry Date"
              placeholder="Awaiting AI extraction..."
              {...register('expiration_date')}
            />
            <InputField
              label="Quantity Affected"
              placeholder="Awaiting AI extraction..."
              {...register('quantity_affected')}
            />
          </div>
        </FormSection>

        {/* SECTION 3: Complaint Details */}
        <FormSection number="3" title="COMPLAINT DETAILS">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField
              label="Complaint Type"
              placeholder="Awaiting AI extraction..."
              isHighlighted={highlightedFields.defect_category}
              {...register('defect_category')}
            />
            <DateField
              label="Complaint Date"
              placeholder="Awaiting AI extraction..."
              {...register('event_date')}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold text-slate-700">Detailed Complaint Description</label>
            <motion.textarea
              animate={
                highlightedFields.description
                  ? { backgroundColor: ['#eff6ff', '#f8fafc'], borderColor: ['#3b82f6', '#e2e8f0'] }
                  : {}
              }
              transition={{ duration: 1.2 }}
              {...register('description')}
              rows={3}
              placeholder="Awaiting AI extraction..."
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
            />
            {errors.description && (
              <p className="text-[10px] font-medium text-rose-500 mt-0.5">{errors.description.message}</p>
            )}
          </div>
        </FormSection>

        {/* SECTION 4: Initial Assessment & Priority */}
        <FormSection number="4" title="INITIAL ASSESSMENT & PRIORITY">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Initial Severity</label>
              <select
                {...register('severity')}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all"
              >
                <option value="CRITICAL">Critical</option>
                <option value="MAJOR">Major</option>
                <option value="MINOR">Minor</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">Priority</label>
              <select
                {...register('priority')}
                className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/10 transition-all"
              >
                <option value="P1_CRITICAL">P1 - Critical</option>
                <option value="P2_HIGH">P2 - High</option>
                <option value="P3_MEDIUM">P3 - Medium</option>
                <option value="P4_LOW">P4 - Low</option>
              </select>
            </div>
          </div>
        </FormSection>

        {/* Bottom Buttons */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={handleResetForm}
            className="px-4 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-all flex items-center gap-1.5 shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5 text-slate-400" /> Reset Form
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving Complaint...' : 'Save Complaint'}</span>
          </motion.button>
        </div>
      </form>
    </Card>
  );
};
