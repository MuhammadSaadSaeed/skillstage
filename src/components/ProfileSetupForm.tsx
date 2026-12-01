'use client';

import { useState, useEffect } from 'react';
import { Save, Loader } from 'lucide-react';

const PAKISTANI_UNIVERSITIES = [
  'University of Karachi',
  'NED University',
  'FAST University',
  'LUMS',
  'University of Punjab',
  'COMSATS',
  'UET Lahore',
  'IBA Karachi',
  'GIKI',
  'Other'
];

const DEGREE_PROGRAMS = [
  'BS Computer Science',
  'BS Software Engineering',
  'BS Data Science',
  'BS Artificial Intelligence',
  'BS Information Technology',
  'BS Electrical Engineering',
  'BS Business Administration',
  'Other'
];

const TARGET_FIELDS = [
  'Software Development',
  'Artificial Intelligence',
  'Data Science',
  'Web Development',
  'Mobile Development',
  'DevOps',
  'Cloud Computing',
  'Cybersecurity',
  'Finance',
  'Telecommunications'
];

const PAKISTANI_COMPANIES = [
  'Devsinc',
  'Systems Limited',
  'Netsol',
  'HBL',
  'Telenor',
  'Jazz',
  'PTCL',
  'Careem',
  'Daraz',
  'Other'
];

interface ProfileData {
  name: string;
  university: string;
  degree: string;
  targetField: string;
  jobField: string;
  targetCompany: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  language: 'English' | 'Bilingual';
}

interface ProfileSetupFormProps {
  onProfileSaved: (profile: any) => void;
}

export default function ProfileSetupForm({ onProfileSaved }: ProfileSetupFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [jobRoles, setJobRoles] = useState<any[]>([]);
  const [formData, setFormData] = useState<ProfileData>({
    name: '',
    university: PAKISTANI_UNIVERSITIES[0],
    degree: DEGREE_PROGRAMS[0],
    targetField: TARGET_FIELDS[0],
    jobField: '',
    targetCompany: PAKISTANI_COMPANIES[0],
    difficulty: 'Medium',
    language: 'English',
  });

  useEffect(() => {
    fetchJobRoles();
  }, []);

  const fetchJobRoles = async () => {
    try {
      const response = await fetch('/api/admin/job-roles');
      const result = await response.json();
      if (result.success && result.roles.length > 0) {
        setJobRoles(result.roles);
        setFormData(prev => ({
          ...prev,
          jobField: result.roles[0].name
        }));
      }
    } catch (error) {
      console.error('Failed to fetch job roles:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Get CV data from localStorage if available
      const cvData = localStorage.getItem('cv_data');
      const cvInfo = cvData ? JSON.parse(cvData) : null;

      const profilePayload = {
        ...formData,
        cvSkills: cvInfo?.extractedInfo?.skills || [],
        cvProjectSummary: cvInfo?.extractedInfo?.projectSummary || '',
        cvContent: cvInfo?.content || ''
      };

      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profilePayload),
      });

      const result = await response.json();
      
      if (result.success) {
        onProfileSaved(result.profile);
      } else {
        alert('Failed to save profile: ' + (result.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Profile save error:', error);
      alert('Failed to save profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field: keyof ProfileData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={formData.name}
            onChange={(e) => handleChange('name', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Enter your full name"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            University *
          </label>
          <select
            value={formData.university}
            onChange={(e) => handleChange('university', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {PAKISTANI_UNIVERSITIES.map(university => (
              <option key={university} value={university}>
                {university}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Degree Program *
          </label>
          <select
            value={formData.degree}
            onChange={(e) => handleChange('degree', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {DEGREE_PROGRAMS.map(degree => (
              <option key={degree} value={degree}>
                {degree}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Target Field *
          </label>
          <select
            value={formData.targetField}
            onChange={(e) => handleChange('targetField', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {TARGET_FIELDS.map(field => (
              <option key={field} value={field}>
                {field}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Job Field *
          </label>
          <select
            value={formData.jobField}
            onChange={(e) => handleChange('jobField', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {jobRoles.map(role => (
              <option key={role.id} value={role.name}>
                {role.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Target Pakistani Company *
          </label>
          <select
            value={formData.targetCompany}
            onChange={(e) => handleChange('targetCompany', e.target.value)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            {PAKISTANI_COMPANIES.map(company => (
              <option key={company} value={company}>
                {company}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Interview Difficulty *
          </label>
          <select
            value={formData.difficulty}
            onChange={(e) => handleChange('difficulty', e.target.value as any)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="Easy">Easy (Beginner)</option>
            <option value="Medium">Medium (Standard)</option>
            <option value="Hard">Hard (Advanced)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2">
            Language Preference *
          </label>
          <select
            value={formData.language}
            onChange={(e) => handleChange('language', e.target.value as any)}
            className="w-full bg-secondary border border-border rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
          >
            <option value="English">English Only</option>
            <option value="Bilingual">Bilingual Urdu/English</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isLoading}
        className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isLoading ? (
          <>
            <Loader className="animate-spin" size={20} />
            <span>Saving Profile...</span>
          </>
        ) : (
          <>
            <Save size={20} />
            <span>Save Profile & Continue</span>
          </>
        )}
      </button>
    </form>
  );
}