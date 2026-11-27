import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { PlusCircle, Upload, AlertCircle, CheckCircle, ArrowLeft } from 'lucide-react';

const ReportBugPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Backend',
    severity: 'Medium',
  });
  const [screenshot, setScreenshot] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setScreenshot(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = new FormData();
      payload.append('title', formData.title);
      payload.append('description', formData.description);
      payload.append('category', formData.category);
      payload.append('severity', formData.severity);
      if (screenshot) {
        payload.append('screenshot', screenshot);
      }

      await api.createBug(payload);
      setSuccess('Bug report cataloged successfully.');
      setTimeout(() => {
        navigate('/bugs');
      }, 1200);
    } catch (err) {
      setError(err.message || 'Failed to submit bug report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6 flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          className="text-xs font-semibold text-charcoal/70 hover:text-burgundy flex items-center space-x-1.5 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to safety</span>
        </button>
        <span className="text-xs uppercase tracking-widest text-gold font-semibold font-mono">
          Protocol: Incident Entry
        </span>
      </div>

      <div className="bg-cream border border-gold/40 rounded-sm shadow-luxury p-6 sm:p-10">
        <div className="border-b border-gold/30 pb-5 mb-8">
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-burgundy flex items-center space-x-3">
            <PlusCircle className="w-7 h-7 text-gold stroke-[2]" />
            <span>Document New Operational Defect</span>
          </h1>
          <p className="text-sm text-espresso/70 mt-1">
            Provide precise details, category classification, severity rating and evidence for swift triage.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-sm bg-burgundy/10 border border-burgundy/30 text-burgundy text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 rounded-sm bg-status-green/10 border border-status-green/30 text-status-green text-xs flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Bug Title */}
          <div>
            <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
              Defect Title *
            </label>
            <input
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Inconsistent currency rounding on vault payout calculation"
              className="block w-full px-3.5 py-2.5 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
            />
          </div>

          {/* Category & Severity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                Technical Category *
              </label>
              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="block w-full py-2.5 px-3.5 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none"
              >
                <option value="Security">Security & Authentication</option>
                <option value="Backend">Backend / API Service</option>
                <option value="Database">Database & Data Integrity</option>
                <option value="UI/UX">UI / Frontend Rendering</option>
                <option value="Performance">Performance & Latency</option>
                <option value="General">General Inconsistency</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
                Severity Level *
              </label>
              <select
                name="severity"
                value={formData.severity}
                onChange={handleChange}
                className="block w-full py-2.5 px-3.5 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none"
              >
                <option value="Low">Low – Minor cosmetic imperfection</option>
                <option value="Medium">Medium – Non-blocking workflow glitch</option>
                <option value="High">High – Significant business logic failure</option>
                <option value="Critical">Critical – System crash or security breach</option>
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
              Comprehensive Description & Reproduction Steps *
            </label>
            <textarea
              name="description"
              rows={5}
              required
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe what occurred, steps taken, expected behavior vs observed behavior..."
              className="block w-full px-3.5 py-2.5 text-sm bg-ivory/60 border border-gold/40 rounded-sm text-espresso focus:ring-1 focus:ring-burgundy focus:border-burgundy focus:outline-none placeholder-charcoal/40"
            ></textarea>
          </div>

          {/* Screenshot Upload */}
          <div>
            <label className="block text-xs font-semibold text-espresso uppercase tracking-wider mb-1.5">
              Diagnostic Evidence / Screenshot (Optional)
            </label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-gold/40 border-dashed rounded-sm bg-ivory/40 hover:bg-ivory/70 transition">
              <div className="space-y-1 text-center">
                <Upload className="mx-auto h-9 w-9 text-gold" />
                <div className="flex text-xs text-charcoal/80 justify-center">
                  <label
                    htmlFor="file-upload"
                    className="relative cursor-pointer rounded-sm font-semibold text-burgundy hover:text-burgundy-dark underline"
                  >
                    <span>Upload an image file</span>
                    <input
                      id="file-upload"
                      name="screenshot"
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="pl-1">or drag and drop</p>
                </div>
                <p className="text-[11px] text-charcoal/60">PNG, JPG, JPEG, WEBP up to 16MB</p>
              </div>
            </div>

            {previewUrl && (
              <div className="mt-4 p-3 bg-ivory border border-gold/30 rounded-sm flex items-center space-x-3">
                <img
                  src={previewUrl}
                  alt="Upload Preview"
                  className="w-16 h-16 object-cover rounded-sm border border-gold/50"
                />
                <div className="text-xs text-espresso">
                  <p className="font-semibold">{screenshot?.name}</p>
                  <p className="text-charcoal/60 font-mono text-[10px]">
                    {(screenshot?.size / 1024).toFixed(1)} KB
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4 flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/bugs')}
              className="px-5 py-2.5 text-sm font-semibold text-charcoal/80 hover:text-espresso bg-ivory border border-gold/40 rounded-sm transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 text-sm font-semibold text-cream bg-burgundy hover:bg-burgundy-dark border border-gold/50 rounded-sm shadow-md transition disabled:opacity-60"
            >
              {loading ? 'Submitting Defect...' : 'Submit Bug Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ReportBugPage;
