import React, { useState } from 'react';
import { saveCompanyConfig, recommendRoles } from '../services/api';

export default function CompanyConfigPanel({ isBusy, setStatus, resumeIndexed }) {
  const [isOpen, setIsOpen] = useState(false);
  const [recommending, setRecommending] = useState(false);
  const [recommendedRoles, setRecommendedRoles] = useState([]);
  
  const [config, setConfig] = useState({
    companyName: '',
    role: '',
    jobDescription: '',
    requiredSkills: '',
    preferredSkills: '',
    interviewFocus: '',
    interviewType: 'Technical',
    specificInstructions: ''
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setConfig(prev => ({ ...prev, [name]: value }));
  };

  const handleRecommend = async () => {
    if (recommending || !resumeIndexed) return;
    setIsOpen(true); // Open the panel when recommending
    setRecommending(true);
    setStatus('loading');
    try {
      const data = await recommendRoles();
      setRecommendedRoles(data.roles || []);
      setStatus('ready');
    } catch (err) {
      console.error(err);
      setStatus('error');
    } finally {
      setRecommending(false);
    }
  };

  const selectRole = (roleItem) => {
    setConfig(prev => ({
      ...prev,
      role: roleItem.role,
      requiredSkills: roleItem.requiredSkills.join(', ')
    }));
  };

  const handleSave = async () => {
    if (isBusy || !config.role) return;
    setStatus('loading');
    
    // Process comma separated skills into arrays
    const payload = {
      ...config,
      requiredSkills: config.requiredSkills.split(',').map(s => s.trim()).filter(s => s),
      preferredSkills: config.preferredSkills.split(',').map(s => s.trim()).filter(s => s),
    };

    try {
      await saveCompanyConfig(payload);
      setStatus('ready');
      setIsOpen(false);
    } catch (err) {
      console.error(err);
      setStatus('error');
    }
  };

  if (!isOpen) {
    return (
      <div className="bg-bg-1 border border-app-border p-6 transition-colors duration-250 flex justify-between items-center">
        <div>
          <h2 className="text-[12px] font-mono tracking-widest text-text-2 mb-1 uppercase">
            Company Requirements
          </h2>
          <p className="text-[14px] font-medium text-text-1">
            {config.role ? config.role : 'General Mode'}
          </p>
        </div>
        <div className="flex gap-3">
          {resumeIndexed && (
            <button
              onClick={handleRecommend}
              disabled={isBusy || recommending}
              className="text-[12px] font-mono tracking-widest uppercase text-accent hover:text-accent-h disabled:opacity-50 transition-colors"
            >
              {recommending ? 'Analyzing...' : 'Auto-Recommend'}
            </button>
          )}
          <button 
            onClick={() => setIsOpen(true)}
            disabled={isBusy}
            className="text-[12px] font-mono tracking-widest uppercase text-text-3 hover:text-text-1 disabled:opacity-50 transition-colors"
          >
            {config.role ? 'Edit' : 'Configure'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-bg-1 border border-app-border p-6 transition-colors duration-250">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-[12px] font-mono tracking-widest text-text-2 mb-1 uppercase">
            Company Requirements
          </h2>
          <p className="text-[13px] text-text-3">
            Configure the role to guide the AI interviewer.
          </p>
        </div>
        {resumeIndexed && (
          <button
            onClick={handleRecommend}
            disabled={isBusy || recommending}
            className="text-[12px] font-mono tracking-widest uppercase text-accent hover:text-accent-h disabled:opacity-50 transition-colors"
          >
            {recommending ? 'Analyzing...' : 'Auto-Recommend'}
          </button>
        )}
      </div>

      {recommendedRoles.length > 0 && (
        <div className="mb-6 p-4 border border-app-border bg-bg-2">
          <p className="text-[11px] font-mono tracking-widest text-text-3 uppercase mb-3">Recommended Roles</p>
          <div className="flex flex-wrap gap-2">
            {recommendedRoles.map((r, i) => (
              <button
                key={i}
                onClick={() => selectRole(r)}
                className="border border-app-border text-[12px] font-mono text-text-2 py-1 px-2 hover:border-accent hover:text-accent transition-colors bg-bg-1"
              >
                {r.role}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-text-3 uppercase mb-1">Company Name</label>
          <input type="text" name="companyName" value={config.companyName} onChange={handleChange} disabled={isBusy} className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2 px-3 text-[13px] outline-none focus:border-accent" placeholder="e.g. Acme Corp" />
        </div>
        
        <div>
          <label className="block text-[11px] font-semibold text-text-3 uppercase mb-1">Role <span className="text-danger">*</span></label>
          <input type="text" name="role" value={config.role} onChange={handleChange} disabled={isBusy} className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2 px-3 text-[13px] outline-none focus:border-accent" placeholder="e.g. Backend Developer" />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-text-3 uppercase mb-1">Required Skills (comma separated)</label>
          <input type="text" name="requiredSkills" value={config.requiredSkills} onChange={handleChange} disabled={isBusy} className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2 px-3 text-[13px] outline-none focus:border-accent" placeholder="e.g. Node.js, Express, PostgreSQL" />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-text-3 uppercase mb-1">Interview Type</label>
          <select 
            name="interviewType" 
            value={config.interviewType} 
            onChange={handleChange} 
            disabled={isBusy} 
            className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2 px-3 text-[13px] outline-none focus:border-accent"
          >
            <option value="Technical">Technical Interview</option>
            <option value="HR / Behavioral">HR / Behavioral Interview</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-text-3 uppercase mb-1">Interview Focus</label>
          <textarea name="interviewFocus" value={config.interviewFocus} onChange={handleChange} disabled={isBusy} className="w-full bg-bg-2 border border-app-border rounded-sm text-text-1 py-2 px-3 text-[13px] outline-none focus:border-accent resize-y min-h-[60px]" placeholder="e.g. API design, Database scalability, Cultural fit" />
        </div>

        <div className="flex gap-3 mt-4">
          <button 
            onClick={handleSave}
            disabled={isBusy || !config.role.trim()}
            className="flex-1 bg-accent text-bg-0 py-2.5 px-4 font-mono text-[12px] uppercase tracking-widest hover:bg-accent-h transition-colors disabled:opacity-50"
          >
            Save Configuration
          </button>
          <button 
            onClick={() => setIsOpen(false)}
            disabled={isBusy}
            className="flex-1 bg-bg-2 border border-app-border text-text-2 py-2.5 px-4 font-mono text-[12px] uppercase tracking-widest hover:text-text-1 hover:border-text-3 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
