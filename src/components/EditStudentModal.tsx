import React, { useState } from 'react';
import { useStudents } from '../hooks/useStudents';
import { X, Pencil } from 'lucide-react';
import type { Student } from '../types';

interface Props {
  student: Student;
  onClose: () => void;
}

const EditStudentModal: React.FC<Props> = ({ student, onClose }) => {
  const { updateStudent } = useStudents();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    fullName: student.fullName,
    mobileNumber: student.mobileNumber,
    grade: student.grade.toString(),
    academicYear: student.academicYear,
    admissionDate: student.admissionDate || '',
    remarks: student.remarks || ''
  });

  const [annualFees, setAnnualFees] = useState(student.feeStructure.annualFees.toString());
  const [installments, setInstallments] = useState<string[]>(
    student.feeStructure.installments.map(String)
  );

  const handleInstallmentCountChange = (count: number) => {
    const safeCount = Math.max(1, Math.min(12, count));
    setInstallments(prev => {
      if (safeCount > prev.length) {
        return [...prev, ...Array(safeCount - prev.length).fill('')];
      }
      return prev.slice(0, safeCount);
    });
  };

  const handleInstallmentChange = (index: number, value: string) => {
    setInstallments(prev => {
      const updated = [...prev];
      updated[index] = value;
      return updated;
    });
  };

  const installmentsSum = installments.reduce((sum, val) => sum + (Number(val) || 0), 0);
  const totalPaid = student.paymentHistory.reduce((sum, p) => sum + (p.amount || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const parsedAnnualFees = Number(annualFees) || installmentsSum;
    const parsedInstallments = installments.map(val => Number(val) || 0);

    if (parsedAnnualFees <= 0) {
      alert('Please enter a valid total fee amount.');
      setLoading(false);
      return;
    }

    if (parsedInstallments.some(amt => amt <= 0)) {
      alert('Please enter a valid amount greater than 0 for every installment.');
      setLoading(false);
      return;
    }

    if (installmentsSum !== parsedAnnualFees) {
      const proceed = window.confirm(
        `Sum of installments (₹${installmentsSum.toLocaleString()}) does not match Total Fees (₹${parsedAnnualFees.toLocaleString()}). Continue anyway?`
      );
      if (!proceed) {
        setLoading(false);
        return;
      }
    }

    const newPendingBalance = Math.max(0, installmentsSum - totalPaid);
    const newStatus =
      newPendingBalance === 0 ? 'Fully Paid' : totalPaid > 0 ? 'Partial Paid' : 'Pending';

    const updateData: Partial<Student> = {
      fullName: formData.fullName,
      mobileNumber: formData.mobileNumber,
      grade: parseInt(formData.grade),
      academicYear: formData.academicYear,
      admissionDate: formData.admissionDate,
      joiningInstallment: 1,
      feeStructure: {
        annualFees: parsedAnnualFees,
        installments: parsedInstallments
      },
      totalPaid,
      pendingBalance: newPendingBalance,
      status: newStatus,
      remarks: formData.remarks
    };

    try {
      await updateStudent(student.id!, updateData);
      onClose();
    } catch (err: unknown) {
      const error = err as Error;
      console.error(error);
      alert(`Failed to update student: ${error.message || 'Please try again.'}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-t-3xl sm:rounded-2xl shadow-xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom sm:zoom-in-95 duration-300">
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/50 shrink-0">
          <div className="flex items-center">
            <div className="bg-amber-100 p-2 rounded-lg mr-3">
              <Pencil className="w-5 h-5 text-amber-600" />
            </div>
            <h2 className="text-lg md:text-xl font-bold text-gray-900 tracking-tight">
              Edit Student & Fee Plan
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 md:gap-6">
            <div className="col-span-1 md:col-span-2">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Full Name
              </label>
              <input
                required
                type="text"
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold"
                value={formData.fullName}
                onChange={e => setFormData({ ...formData, fullName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Mobile Number
              </label>
              <input
                required
                type="tel"
                pattern="[0-9]{10}"
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold font-mono"
                value={formData.mobileNumber}
                onChange={e => setFormData({ ...formData, mobileNumber: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Grade / Standard
              </label>
              <select
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none cursor-pointer text-base font-semibold"
                value={formData.grade}
                onChange={e => setFormData({ ...formData, grade: e.target.value })}
              >
                {[5, 6, 7, 8, 9, 10].map(g => (
                  <option key={g} value={g}>
                    Grade {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Academic Year
              </label>
              <select
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none cursor-pointer text-base font-semibold"
                value={formData.academicYear}
                onChange={e => setFormData({ ...formData, academicYear: e.target.value })}
              >
                <option value="2024-25">2024-25</option>
                <option value="2025-26">2025-26</option>
                <option value="2026-27">2026-27</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Admission Date
              </label>
              <input
                type="date"
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold"
                value={formData.admissionDate}
                onChange={e => setFormData({ ...formData, admissionDate: e.target.value })}
              />
            </div>

            <div className="col-span-1 md:col-span-2 bg-gray-50/80 p-4 md:p-5 rounded-2xl border-2 border-gray-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  Fee Structure
                </p>
                <p className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                  Already Paid: ₹{totalPaid.toLocaleString()} ({student.paymentHistory.length}{' '}
                  {student.paymentHistory.length === 1 ? 'payment' : 'payments'})
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                    Total Fees (₹)
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold"
                    value={annualFees}
                    onChange={e => setAnnualFees(e.target.value)}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                    No. of Installments
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="12"
                    className="w-full px-4 py-3 bg-white border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold"
                    value={installments.length}
                    onChange={e => handleInstallmentCountChange(parseInt(e.target.value) || 1)}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2 ml-1">
                  <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Installment Amounts (₹)
                  </label>
                  <span
                    className={`text-xs font-bold ${
                      Number(annualFees) > 0 && installmentsSum !== Number(annualFees)
                        ? 'text-rose-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    Sum: ₹{installmentsSum.toLocaleString()} • New Balance: ₹
                    {Math.max(0, installmentsSum - totalPaid).toLocaleString()}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {installments.map((amount, idx) => (
                    <div key={idx}>
                      <label className="block text-[11px] font-semibold text-gray-500 mb-1 ml-1">
                        Installment {idx + 1}
                      </label>
                      <input
                        required
                        type="number"
                        min="1"
                        className="w-full px-3 py-2.5 bg-white border-2 border-gray-100 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-sm font-semibold"
                        placeholder="Amount"
                        value={amount}
                        onChange={e => handleInstallmentChange(idx, e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="col-span-1 md:col-span-2">
              <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">
                Remarks (Optional)
              </label>
              <input
                type="text"
                className="w-full px-4 py-3.5 bg-gray-50 border-2 border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all outline-none text-base font-semibold"
                placeholder="Any special notes..."
                value={formData.remarks}
                onChange={e => setFormData({ ...formData, remarks: e.target.value })}
              />
            </div>
          </div>

          <div className="mt-8 flex gap-3 pb-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 border-2 border-gray-100 text-gray-600 font-bold rounded-2xl hover:bg-gray-50 transition-colors active:scale-[0.98]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-[1.5] py-4 bg-blue-600 text-white font-bold rounded-2xl hover:bg-blue-700 shadow-md shadow-blue-200 transition-all hover:shadow-lg disabled:opacity-70 flex items-center justify-center active:scale-[0.98]"
            >
              {loading ? (
                <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Pencil className="w-4 h-4 mr-2" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditStudentModal;
