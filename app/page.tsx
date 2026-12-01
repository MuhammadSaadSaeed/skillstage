'use client';

import { useState, useEffect } from 'react';
import { Upload, User, GraduationCap, Building, Target, Languages, Download } from 'lucide-react';
import ProfileSetupForm from '@/src/components/ProfileSetupForm';

const sampleCV = `Ahmed Khan - Computer Science Student
University of Karachi - BS Computer Science (Expected 2024)

SKILLS:
- Programming: JavaScript, TypeScript, Python, Java
- Frontend: React.js, Next.js, Tailwind CSS
- Backend: Node.js, Express.js, Django
- Databases: MongoDB, PostgreSQL, MySQL
- Tools: Git, Docker, AWS

PROJECTS:
1. E-Commerce Platform (Full Stack)
   - Built using MERN stack (MongoDB, Express, React, Node.js)
   - Implemented user authentication, product catalog, shopping cart
   - Integrated Stripe payment gateway
   - Deployed on AWS EC2 with CI/CD pipeline

2. AI-Based Resume Analyzer
   - Python project using Natural Language Processing
   - Extracts skills and experience from resumes
   - Provides matching score with job descriptions
   - Built with FastAPI and scikit-learn

EXPERIENCE:
- Software Engineering Intern at Devsinc (Summer 2023)
  - Worked on microservices architecture
  - Developed REST APIs for client applications
  - Participated in agile development process`;

export default function HomePage() {
  const [cvText, setCvText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<any>(null);
  const [studentProfile, setStudentProfile] = useState<any>(null);

  useEffect(() => {
    // Check for existing profile in localStorage
    const savedProfile = localStorage.getItem('skillstage_profile');
    if (savedProfile) {
      setStudentProfile(JSON.parse(savedProfile));
    }
  }, []);

  const handleFileUpload = async (file: File) => {
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    
    // Get current profile data if available, otherwise use defaults
    let profileData = null;
    const savedProfile = localStorage.getItem('skillstage_profile');
    if (savedProfile) {
      profileData = JSON.parse(savedProfile);
      formData.append('jobField', profileData.jobField);
      formData.append('selectedField', profileData.targetField);
      formData.append('targetCompany', profileData.targetCompany);
      formData.append('language', profileData.language);
    } else {
      // Default values if no profile exists yet
      formData.append('jobField', 'Software Engineer');
      formData.append('selectedField', 'Software Development');
      formData.append('targetCompany', 'Devsinc');
      formData.append('language', 'English');
    }

    try {
      const response = await fetch('/api/cv/upload', {
        method: 'POST',
        body: formData,
      });

      const result = await response.json();
      
      if (!result.success) {
        alert(`CV upload failed: ${result.error}`);
        return;
      }
      
      setUploadResult(result);
      
      // Always update the CV text display
      setCvText(result.cvText || 'CV content loaded successfully');
      
      // Save CV session to localStorage for persistence across pages
      const cvSession = {
        cvText: result.cvText,
        atsScore: result.atsScore,
        skills: result.skills,
        mainProject: result.mainProject,
        projectSummary: result.mainProject, // Alias for compatibility
        suggestions: result.suggestions,
        jobField: result.jobField,
        targetCompany: result.targetCompany,
        language: result.language,
        uploadedAt: new Date().toISOString()
      };
      
      localStorage.setItem('skillstage_cv_session', JSON.stringify(cvSession));
      console.log('CV session saved to localStorage:', cvSession);
      
      // Also save to backend via profile update
      if (profileData) {
        try {
          const profileUpdate = {
            ...profileData,
            cvSkills: result.skills,
            cvProjectSummary: result.mainProject,
            cvContent: result.cvText
          };
          
          const backendResponse = await fetch('/api/profile', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(profileUpdate)
          });
          
          const backendResult = await backendResponse.json();
          if (backendResult.success) {
            console.log('CV data synced to backend successfully');
            localStorage.setItem('skillstage_profile', JSON.stringify(backendResult.profile));
          } else {
            console.error('Backend sync failed:', backendResult.error);
          }
        } catch (backendError) {
          console.error('Failed to sync CV to backend:', backendError);
        }
      }
      
      alert('CV uploaded and analyzed successfully! You can now proceed to the interview.');
      
    } catch (error: any) {
      console.error('Upload failed:', error);
      alert(`CV upload failed: ${error.message}. Please try again.`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUseSampleCV = async () => {
    try {
      setIsUploading(true);
      
      // Create a proper File object from the sample CV text
      const blob = new Blob([sampleCV], { type: 'text/plain' });
      const file = new File([blob], 'sample-cv.txt', { 
        type: 'text/plain',
        lastModified: Date.now()
      });
      
      console.log('Processing sample CV as text file');
      
      // Process it through the upload API (text files work better than PDF)
      await handleFileUpload(file);
      
    } catch (error: any) {
      console.error('Sample CV processing failed:', error);
      alert(`Failed to process sample CV: ${error.message}. Please try the file upload instead.`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleProfileSaved = (profile: any) => {
    setStudentProfile(profile);
    localStorage.setItem('skillstage_profile', JSON.stringify(profile));
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column - Profile Setup */}
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center space-x-3 mb-6">
            <User className="text-primary" size={24} />
            <h2 className="text-2xl font-semibold">Student Profile & Setup</h2>
          </div>
          
          {studentProfile ? (
            <div className="space-y-4">
              <div className="bg-secondary p-4 rounded-lg">
                <h3 className="text-lg font-semibold mb-2">Current Profile</h3>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <p className="text-muted-foreground">Name</p>
                    <p className="font-medium">{studentProfile.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">University</p>
                    <p className="font-medium">{studentProfile.university}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Degree</p>
                    <p className="font-medium">{studentProfile.degree}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Target Field</p>
                    <p className="font-medium">{studentProfile.targetField}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Job Field</p>
                    <p className="font-medium">{studentProfile.jobField}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Target Company</p>
                    <p className="font-medium">{studentProfile.targetCompany}</p>
                  </div>
                </div>
                <button
                  onClick={() => setStudentProfile(null)}
                  className="mt-4 text-sm text-muted-foreground hover:text-foreground"
                >
                  Change Profile
                </button>
              </div>
              
              <div className="text-center">
                <a
                  href="/interview"
                  className="inline-flex items-center justify-center px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                >
                  Start Practice Interview →
                </a>
              </div>
            </div>
          ) : (
            <ProfileSetupForm onProfileSaved={handleProfileSaved} />
          )}
        </div>

        {/* Right Column - CV Upload */}
        <div className="bg-secondary/50 rounded-xl p-6">
          <div className="flex items-center space-x-3 mb-6">
            <Upload className="text-primary" size={24} />
            <h2 className="text-2xl font-semibold">CV Upload & Processing</h2>
          </div>

          <div className="space-y-6">
            <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
              <Upload className="mx-auto mb-4 text-muted-foreground" size={48} />
              <p className="text-muted-foreground mb-4">
                Upload your CV (PDF or TXT) for AI analysis
              </p>
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileUpload(file);
                }}
                className="hidden"
                id="cv-upload"
              />
              <label
                htmlFor="cv-upload"
                className="inline-flex items-center justify-center px-6 py-3 bg-secondary hover:bg-secondary/80 rounded-lg cursor-pointer transition-colors font-medium"
              >
                {isUploading ? 'Uploading...' : 'Upload CV'}
              </label>
              <button
                onClick={handleUseSampleCV}
                className="ml-4 inline-flex items-center justify-center px-6 py-3 bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg transition-colors font-medium"
              >
                <Download size={16} className="mr-2" />
                Use Sample CS Student CV
              </button>
            </div>

            {cvText && (
              <div>
                <h3 className="text-lg font-semibold mb-3">CV Content</h3>
                <div className="bg-secondary p-4 rounded-lg max-h-60 overflow-y-auto">
                  <pre className="text-sm whitespace-pre-wrap">{cvText}</pre>
                </div>
              </div>
            )}

            {uploadResult?.success && (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-semibold">CV Analysis Results</h3>
                  <div className="flex items-center space-x-2">
                    <div className="text-center">
                      <div className={`px-4 py-2 rounded-lg font-bold text-lg ${
                        uploadResult.atsScore >= 80 ? 'bg-green-500/20 text-green-400' :
                        uploadResult.atsScore >= 60 ? 'bg-yellow-500/20 text-yellow-400' :
                        'bg-red-500/20 text-red-400'
                      }`}>
                        ATS Score: {uploadResult.atsScore}/100
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">Applicant Tracking System</p>
                    </div>
                    <a
                      href="/interview"
                      className="px-6 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                    >
                      Proceed to Interview →
                    </a>
                  </div>
                </div>
                
                <div className="bg-secondary p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Detected Skills:</h4>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {uploadResult.skills.map((skill: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                  
                  <h4 className="font-medium mb-2">Main Project:</h4>
                  <p className="text-muted-foreground mb-4">{uploadResult.mainProject}</p>
                  
                  <h4 className="font-medium mb-2">Improvement Suggestions:</h4>
                  <ul className="space-y-2">
                    {uploadResult.suggestions.map((suggestion: string, index: number) => (
                      <li key={index} className="flex items-start">
                        <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 mr-3 flex-shrink-0" />
                        <span className="text-sm text-muted-foreground">{suggestion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Features Overview */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-6 text-center">How SkillStage AI Helps You</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-secondary/50 p-6 rounded-xl text-center">
            <GraduationCap className="mx-auto mb-4 text-primary" size={32} />
            <h3 className="font-semibold mb-2">Personalized Practice</h3>
            <p className="text-muted-foreground text-sm">
              AI-generated questions tailored to your CV and target Pakistani companies
            </p>
          </div>
          <div className="bg-secondary/50 p-6 rounded-xl text-center">
            <Building className="mx-auto mb-4 text-primary" size={32} />
            <h3 className="font-semibold mb-2">Company-Specific</h3>
            <p className="text-muted-foreground text-sm">
              Practice for top Pakistani companies like Devsinc, Systems Limited, Netsol, HBL
            </p>
          </div>
          <div className="bg-secondary/50 p-6 rounded-xl text-center">
            <Target className="mx-auto mb-4 text-primary" size={32} />
            <h3 className="font-semibold mb-2">Adaptive Feedback</h3>
            <p className="text-muted-foreground text-sm">
              Counter-questions to improve weak answers with detailed 5-dimension evaluation
            </p>
          </div>
          <div className="bg-secondary/50 p-6 rounded-xl text-center">
            <Languages className="mx-auto mb-4 text-primary" size={32} />
            <h3 className="font-semibold mb-2">Bilingual Support</h3>
            <p className="text-muted-foreground text-sm">
              Practice in English or Bilingual Urdu/English mode for authentic Pakistani interviews
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}