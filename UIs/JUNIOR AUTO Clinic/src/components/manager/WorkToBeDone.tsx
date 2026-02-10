import { JobExtendedData } from './JobDetailView';

interface WorkToBeDoneProps {
  data: JobExtendedData;
  onUpdate: (updates: Partial<JobExtendedData>) => void;
}

export function WorkToBeDone({ data, onUpdate }: WorkToBeDoneProps) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
      <h2 className="text-gray-800 mb-6">Work to be Performed</h2>

      <div className="space-y-6">
        {/* Work Description */}
        <div>
          <label className="block text-sm text-gray-700 mb-2">
            Work Description
          </label>
          <textarea
            value={data.workDescription || ''}
            onChange={(e) => onUpdate({ workDescription: e.target.value })}
            rows={6}
            placeholder="Describe the work that needs to be performed..."
            className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          {/* Team Name */}
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Team/Mechanic Name
            </label>
            <input
              type="text"
              value={data.teamName || ''}
              onChange={(e) => onUpdate({ teamName: e.target.value })}
              placeholder="Enter team or mechanic name"
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Expected Release Date */}
          <div>
            <label className="block text-sm text-gray-700 mb-2">
              Expected Release Date
            </label>
            <input
              type="date"
              value={data.expectedReleaseDate || ''}
              onChange={(e) => onUpdate({ expectedReleaseDate: e.target.value })}
              className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
