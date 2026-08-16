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

  const [recommendError, setRecommendError] = useState('');

  const handleRecommend = async () => {
    if (recommending || !resumeIndexed) return;
    setIsOpen(true);
    setRecommending(true);
    setRecommendError('');
    setStatus('loading');
    try {
      const data = await recommendRoles();
      setRecommendedRoles(data.roles || []);
      setStatus('ready');
    } catch (err) {
      console.error('Recommend roles error:', err);
      setRecommendError(err.message || 'Failed to analyze resume for role recommendations.');
      setStatus('error');
    } finally {
      setRecommending(false);
    }
  };

  const selectRole = (roleItem) => {
    setConfig(prev => ({
      ...prev,
      companyName: roleItem.companyName || 'Acme Tech',
      role: roleItem.role,
      requiredSkills: roleItem.requiredSkills ? roleItem.requiredSkills.join(', ') : '',
      interviewType: roleItem.interviewType || 'Technical',
      interviewFocus: roleItem.interviewFocus || ''
    }));
  };

  const handleSave = async () => {
    if (isBusy || !config.role) return;
    setStatus('loading');
    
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
      <section className="glass-card-dark border border-white/5 rounded-3xl p-6 transition-colors duration-250 flex flex-col gap-3 group">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <span className="text-base">🏢</span> Company Requirements
          </h2>
          <button 
            onClick={() => setIsOpen(true)}
            disabled={isBusy}
            className="interactive bg-white/5 border border-white/10 text-white text-xs font-bold py-1.5 px-4 rounded-full cursor-pointer hover:bg-white/10 hover:border-white/20 disabled:opacity-50 transition-all whitespace-nowrap shrink-0"
          >
            {config.role ? 'Edit' : 'Configure'}
          </button>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/5 gap-3">
          <p className="text-xs text-zinc-400 font-medium truncate flex-1">
            {config.role ? `Configured: ${config.role}` : 'No requirements set (General Mode)'}
          </p>
          {resumeIndexed && (
            <button
              onClick={handleRecommend}
              disabled={isBusy || recommending}
              className="interactive bg-primary/10 border border-primary/30 text-primary text-xs font-bold py-1.5 px-3.5 rounded-full cursor-pointer hover:border-primary hover:bg-primary/20 hover:shadow-[0_0_15px_rgba(249,115,22,0.2)] disabled:opacity-50 transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              {recommending ? '⏳ Analyzing...' : '✨ Auto-Recommend'}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="glass-card-dark border border-primary/20 rounded-3xl p-8 transition-colors duration-250">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-[14px] font-bold uppercase tracking-widest text-zinc-300 flex items-center gap-2 mb-1">
            <span className="text-[16px]">🏢</span> Company Requirements
          </h2>
          <p className="text-[13px] text-zinc-500">
            Configure the role to guide the AI interviewer.
          </p>
        </div>
        {resumeIndexed && (
          <button
            onClick={handleRecommend}
            disabled={isBusy || recommending}
            className="interactive bg-primary/10 border border-primary/30 text-primary text-[13px] font-bold py-2 px-4 rounded-full cursor-pointer hover:border-primary hover:bg-primary/20 disabled:opacity-50 transition-all flex items-center gap-2"
          >
            {recommending ? '⏳ Analyzing...' : '✨ Auto-Recommend'}
          </button>
        )}
      </div>

      {recommendError && (
        <div className="mb-6 p-4 border border-red-500/20 bg-red-500/10 text-red-400 rounded-2xl text-xs font-medium">
          ⚠️ {recommendError}
        </div>
      )}

      {recommendedRoles.length > 0 && (
        <div className="mb-6 p-5 border border-primary/20 bg-primary/5 rounded-2xl">
          <p className="text-[12px] font-bold text-primary uppercase mb-3 tracking-widest">Recommended Roles</p>
          <div className="flex flex-wrap gap-2">
            {recommendedRoles.map((r, i) => (
              <button
                key={i}
                onClick={() => selectRole(r)}
                className="interactive bg-[#151515] border border-white/10 text-[13px] font-semibold text-zinc-300 py-1.5 px-4 rounded-full hover:border-primary hover:text-white transition-all hover:shadow-[0_0_10px_rgba(249,115,22,0.3)]"
              >
                {r.role}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5 tracking-wider">Company Name</label>
          <input type="text" name="companyName" value={config.companyName} onChange={handleChange} disabled={isBusy} className="interactive w-full bg-[#151515] border border-white/10 rounded-xl text-white py-3 px-4 text-[14px] outline-none focus:border-primary transition-colors placeholder:text-zinc-600" placeholder="e.g. Acme Corp" />
        </div>
        
        <div>
          <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5 tracking-wider">Role <span className="text-red-400">*</span></label>
          <input type="text" name="role" value={config.role} onChange={handleChange} disabled={isBusy} className="interactive w-full bg-[#151515] border border-white/10 rounded-xl text-white py-3 px-4 text-[14px] outline-none focus:border-primary transition-colors placeholder:text-zinc-600" placeholder="e.g. Backend Developer" />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5 tracking-wider">Required Skills (comma separated)</label>
          <input type="text" name="requiredSkills" value={config.requiredSkills} onChange={handleChange} disabled={isBusy} className="interactive w-full bg-[#151515] border border-white/10 rounded-xl text-white py-3 px-4 text-[14px] outline-none focus:border-primary transition-colors placeholder:text-zinc-600" placeholder="e.g. Node.js, Express, PostgreSQL" />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5 tracking-wider">Interview Type</label>
          <select 
            name="interviewType" 
            value={config.interviewType} 
            onChange={handleChange} 
            disabled={isBusy} 
            className="interactive w-full bg-[#151515] border border-white/10 rounded-xl text-white py-3 px-4 text-[14px] outline-none focus:border-primary transition-colors"
          >
            <option value="Technical">Technical Interview</option>
            <option value="HR / Behavioral">HR / Behavioral Interview</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-zinc-400 uppercase mb-1.5 tracking-wider">Interview Focus</label>
          <textarea name="interviewFocus" value={config.interviewFocus} onChange={handleChange} disabled={isBusy} className="interactive w-full bg-[#151515] border border-white/10 rounded-xl text-white py-3 px-4 text-[14px] outline-none focus:border-primary transition-colors resize-y min-h-[80px] placeholder:text-zinc-600" placeholder="e.g. API design, Database scalability, Cultural fit" />
        </div>

        <div className="flex gap-3 mt-4">
          <button 
            onClick={handleSave}
            disabled={isBusy || !config.role.trim()}
            className="interactive flex-1 bg-gradient-to-r from-primary to-secondary text-white py-3 px-4 rounded-full text-[14px] font-bold hover:scale-105 hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] disabled:opacity-50 transition-all"
          >
            Save Configuration
          </button>
          <button 
            onClick={() => setIsOpen(false)}
            disabled={isBusy}
            className="interactive bg-transparent border border-white/10 text-zinc-300 py-3 px-8 rounded-full text-[14px] font-bold hover:bg-white/5 hover:text-white disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </section>
  );
}
