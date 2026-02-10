import { JobExtendedData } from './JobDetailView';

interface AccessoriesChecklistProps {
  data: JobExtendedData;
  onUpdate: (updates: Partial<JobExtendedData>) => void;
}

const ACCESSORY_ITEMS = [
  { key: 'spareWheel' as const, label: 'Spare Wheel' },
  { key: 'jack' as const, label: 'Jack' },
  { key: 'wheelSpanner' as const, label: 'Wheel Spanner' },
  { key: 'radio' as const, label: 'Radio' },
  { key: 'sideMirrors' as const, label: 'Side Mirrors' },
  { key: 'headrests' as const, label: 'Headrests' },
  { key: 'toolkit' as const, label: 'Toolkit' },
  { key: 'firstAidKit' as const, label: 'First Aid Kit' },
  { key: 'numberPlates' as const, label: 'Number Plates' }
];

export function AccessoriesChecklist({ data, onUpdate }: AccessoriesChecklistProps) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-gray-800 mb-6">Accessories Checklist</h2>

      {/* Checkbox Grid */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        {ACCESSORY_ITEMS.map((item) => (
          <label
            key={item.key}
            className="flex items-center gap-3 p-3 rounded-lg transition-colors"
          >
            <input
              type="checkbox"
              checked={data.accessories?.[item.key] || false}
              readOnly
              disabled
              className="w-4 h-4 text-green-600 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">{item.label}</span>
          </label>
        ))}
      </div>

      {/* Notes */}
      <div>
        <label className="block text-sm text-gray-700 mb-2">
          Additional Notes
        </label>
        <textarea
          value={data.accessoriesNotes || ''}
          readOnly
          rows={4}
          placeholder="Any additional notes about accessories..."
          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
        />
      </div>
    </div>
  );
}
