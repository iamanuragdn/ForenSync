import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldAlert, FolderOpen, Rocket, Loader, Database, UploadCloud,
  FileText, CheckCircle, HardDrive, ChevronRight, XCircle, Plus,
  Minus, BarChart3, Lock, X, File
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { uploadWithCompression } from '../utils/fileCompression';
import './AdminConsole.css';

function AdminConsole() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [isAdminVerifying, setIsAdminVerifying] = useState(true);

  useEffect(() => {
    const verifyAdmin = async () => {
      const saved = localStorage.getItem("forensync_user");
      if (!saved) {
        navigate('/login');
        return;
      }
      
      try {
        const cachedUser = JSON.parse(saved);
        if (!cachedUser.uid) throw new Error("Invalid cache");
        
        const docRef = doc(db, 'users', cachedUser.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setUser(docSnap.data());
        }
      } catch (err) {
        console.error("Firebase admin check failed:", err);
      } finally {
        setIsAdminVerifying(false);
      }
    };
    verifyAdmin();
  }, [navigate]);

  const [folders, setFolders] = useState([]);
  const [pathHistory, setPathHistory] = useState([{ id: '1bmI8_Bkn1airL4qznDJLWGc96wj76smp', name: 'NFSU' }]);
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [statusText, setStatusText] = useState('');
  const [statusType, setStatusType] = useState(''); // 'loading' | 'success' | 'error'
  const [isGlobalSyncing, setIsGlobalSyncing] = useState(false);
  const [syncReport, setSyncReport] = useState(null);
  const [subjectDictionary, setSubjectDictionary] = useState({});
  const fileInputRef = useRef(null);

  // UI State
  const [activeTab, setActiveTab] = useState('drive');
  const [isDragging, setIsDragging] = useState(false);

  // Ingestion State
  const [ingestFile, setIngestFile] = useState(null);
  const [ingestDocType, setIngestDocType] = useState('both');
  const [ingestProgram, setIngestProgram] = useState('btech-mtech-cybersecurity');
  const [ingestSemester, setIngestSemester] = useState('year-1');
  const [ingesting, setIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState(null);

  // Edit & Approve Workflow
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [previewViewMode, setPreviewViewMode] = useState('human'); // 'human' or 'json'
  const [collisionSemesters, setCollisionSemesters] = useState([]);
  const [previewText, setPreviewText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/db/subjects/dictionary`)
      .then(res => res.json())
      .then(data => setSubjectDictionary(data))
      .catch(err => console.error("Failed to load subject dictionary:", err));
  }, []);

  const sanitizeSubjectCode = (text) => {
    if (typeof text !== 'string') return '';
    const homoglyphs = {
        'А': 'A', 'В': 'B', 'С': 'C', 'Е': 'E', 'Н': 'H',
        'К': 'K', 'М': 'M', 'О': 'O', 'Р': 'P', 'Т': 'T',
        'Х': 'X', 'У': 'Y', 'а': 'a', 'в': 'b', 'с': 'c',
        'е': 'e', 'н': 'h', 'к': 'k', 'м': 'm', 'о': 'o',
        'р': 'p', 'т': 't', 'х': 'x', 'у': 'y'
    };
    // Replace homoglyphs
    let clean = Array.from(text).map(char => homoglyphs[char] || char).join('');
    // Replace special dashes with standard hyphen
    clean = clean.replace(/[–—_]/g, '-');
    // Remove all whitespace and invalid characters, then uppercase
    return clean.replace(/[^A-Za-z0-9\-]/g, '').toUpperCase();
  };

  const resolveName = (name) => subjectDictionary[sanitizeSubjectCode(name)] || name;

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };
  
  // Advanced RBAC State
  const [uploadDestination, setUploadDestination] = useState('Official Notes');
  const isStreamlinedUser = user?.adminType === 'ActiveContributor' || user?.adminType === 'CR';

  // Force destination for streamlined users
  useEffect(() => {
    if (isStreamlinedUser) {
      setUploadDestination('Community Notes');
    }
  }, [isStreamlinedUser]);

  const currentFolderId = pathHistory[pathHistory.length - 1].id;

  const handleGlobalSync = async () => {
    if (!window.confirm("Are you sure you want to run a global deep sync? This may take several minutes.")) return;
    setIsGlobalSyncing(true);
    setSyncReport(null);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/sync-global`, {
        method: 'POST',
      });
      const data = await res.json();
      if (res.ok) {
        setSyncReport({
          added: data.addedFiles || [],
          removed: data.removedFiles || []
        });
      } else {
        alert(`Global Sync Failed: ${data.error || 'Server Error'}`);
      }
    } catch (err) {
      alert("Error connecting to server for Global Sync.");
    } finally {
      setIsGlobalSyncing(false);
    }
  };

  useEffect(() => {
    // Only fetch if the user is actually an admin or superadmin!
    if (!user || (user.role !== 'Admin' && user.role !== 'SuperAdmin')) return; 

    fetch(`${import.meta.env.VITE_API_URL}/drive/folders?parentId=${currentFolderId}`)
      .then(res => res.json())
      .then(data => setFolders(data))
      .catch(err => console.error(err));
  }, [currentFolderId, user]);

  const handleFolderClick = (folderId, folderName) => {
    setFolders([]); // Clear immediately for smooth transition
    setPathHistory([...pathHistory, { id: folderId, name: folderName }]);
  };

  const handleBreadcrumbClick = (index) => {
    if (index === pathHistory.length - 1) return; // Already on this segment
    setFolders([]);
    setPathHistory(pathHistory.slice(0, index + 1));
  };

  const handleFileSelect = (e) => {
    if (e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleRemoveFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  };

  const setStatus = (text, type) => {
    setStatusText(text);
    setStatusType(type);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setStatus("Please select a file.", 'error');
      return;
    }

    setStatus("Compressing and preparing file...", 'loading');
    let compressedFile = file;
    try {
      compressedFile = await uploadWithCompression(file);
    } catch (err) {
      if (err.message === 'FILE_TOO_LARGE') {
        setStatus("File exceeds 10MB limit.", 'error');
        return;
      }
      console.error("Compression Error:", err);
      setStatus("Compression failed. Please try a different file.", 'error');
      return;
    }

    setStatus("Uploading to Drive and syncing to Firebase...", 'loading');

    // Auto-extract metadata from current folder path
    const pathNames = pathHistory.map(p => p.name);
    const inferredProgramId = pathNames[1] || 'btech-mtech-cybersecurity';
    const inferredSemester = pathNames.find(n => n.toLowerCase().includes('sem')) || 'sem-1';
    const inferredType = pathNames.find(n => n.toLowerCase() === 'notes' || n.toLowerCase() === 'pyq') || 'Notes';
    const inferredSubject = pathNames.find(n => n.includes('-') && !n.toLowerCase().includes('sem') && n !== inferredProgramId) || 'Global';

    const formData = new FormData();
    formData.append('targetDriveFolderId', currentFolderId);
    formData.append('programId', inferredProgramId);
    formData.append('semesterId', inferredSemester);
    formData.append('subjectId', inferredSubject);
    formData.append('type', inferredType);
    formData.append('fileName', fileName || file.name);
    formData.append('pathArray', JSON.stringify(pathNames));
    formData.append('uid', user.uid);
    formData.append('userName', user.name || 'Unknown');
    formData.append('uploadDestination', uploadDestination);
    formData.append('file', compressedFile);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/admin/upload`, {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setStatus("Success! File uploaded and synced.", 'success');
        setFile(null);
        setFileName('');
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        setStatus("Upload failed. Check server logs.", 'error');
      }
    } catch (error) {
      setStatus("Server connection error.", 'error');
    }
  };

  const handleIngestFileChange = (e) => {
    if (e.target.files[0]) {
      setIngestFile(e.target.files[0]);
    }
  };

  const handleIngest = async () => {
    if (!ingestFile) return alert('Please select a file first.');
    setIngesting(true);
    setIngestMessage(null);
    
    const formData = new FormData();
    formData.append('document', ingestFile);
    formData.append('documentType', ingestDocType);
    formData.append('programId', ingestProgram);
    formData.append('semesterId', ingestSemester);
    
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/extract-document`, {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        setPreviewText(JSON.stringify(data.data, null, 2));
        setCollisionSemesters(data.existingSemesters || []);
        setPreviewViewMode('human');
        setIsPreviewMode(true);
      } else {
        setIngestMessage({ type: 'error', text: data.error || 'Failed to extract.' });
      }
    } catch (error) {
      console.error(error);
      setIngestMessage({ type: 'error', text: 'Network error during extraction.' });
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveDocument = async () => {
    setIsSaving(true);
    setIngestMessage(null);

    let finalData;
    try {
      finalData = JSON.parse(previewText);
    } catch (err) {
      setIngestMessage({ type: 'error', text: 'Invalid JSON format. Please check your syntax.' });
      setIsSaving(false);
      return;
    }

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/admin/save-document`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          programId: ingestProgram,
          semesterId: ingestSemester,
          extractedData: finalData
        })
      });
      
      const data = await res.json();
      if (res.ok) {
        setIngestMessage({ type: 'success', text: data.message || 'Data approved and securely bound to Firestore!' });
        setIsPreviewMode(false);
        setIngestFile(null);
        if (document.getElementById('ingest-file-upload')) {
          document.getElementById('ingest-file-upload').value = '';
        }
      } else {
        setIngestMessage({ type: 'error', text: data.error || 'Failed to save.' });
      }
    } catch (error) {
      console.error(error);
      setIngestMessage({ type: 'error', text: 'Network error while saving data.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDiscard = () => {
    if (window.confirm("Are you sure you want to discard this extraction?")) {
      setIsPreviewMode(false);
      setPreviewText('');
      setIngestMessage(null);
      setIngestFile(null);
      if (document.getElementById('ingest-file-upload')) {
        document.getElementById('ingest-file-upload').value = '';
      }
    }
  };

  // --- Render helpers ---

  const renderStatusIcon = () => {
    if (statusType === 'loading') return <Loader size={18} className="spin" />;
    if (statusType === 'success') return <CheckCircle size={18} />;
    if (statusType === 'error') return <XCircle size={18} />;
    return null;
  };

  if (isAdminVerifying) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center' }}>
        <Loader size={40} color="var(--accent-blue)" style={{ animation: 'adminSpin 1s linear infinite' }} />
        <p style={{ marginTop: '15px', color: 'var(--text-secondary)', fontWeight: 'bold' }}>Verifying Admin Security Clearance...</p>
      </div>
    );
  }

  const isAuthorized = user && (
    user.role === 'SuperAdmin' || 
    (user.role === 'Admin' && user.isVerifiedAdmin)
  );

  if (!isAuthorized) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.5rem', color: '#b91c1c', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '12px' }}>
          <ShieldAlert size={40} /> Access Denied
        </h2>
        <p style={{ color: '#64748b', fontSize: '1.1rem', maxWidth: '400px', marginBottom: '25px', lineHeight: '1.5' }}>
          You do not have the required clearance to access the ForenSync Admin Console. This area is strictly for faculty and verified administrators.
        </p>
        <button 
          onClick={() => navigate('/dashboard')} 
          style={{ padding: '12px 24px', background: '#4a6583', color: 'white', borderRadius: '8px', border: 'none', cursor: 'pointer', fontSize: '1rem', fontWeight: 'bold' }}
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="admin-dashboard-container">
      
      <div className="page-header">
        <div className="header-text" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
          <div>
            <h1>Admin Console</h1>
            <p>Manage standard Drive documents or utilize Gemini AI to automate Syllabus and Exam ingestion.</p>
          </div>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={`admin-tab ${activeTab === 'drive' ? 'active' : ''}`} onClick={() => setActiveTab('drive')}>
          <HardDrive size={18} /> Notes Drive Sync
        </button>
        <button className={`admin-tab ${activeTab === 'ingestion' ? 'active' : ''}`} onClick={() => setActiveTab('ingestion')}>
          <Database size={18} /> AI Data Ingestion
        </button>
      </div>

      {activeTab === 'drive' ? (
      <div className="admin-content-wrapper">

        {/* Global Sync */}
        {!isStreamlinedUser && (
        <div className="admin-card global-sync-card">
          <div className="card-header-row">
            <h3>
              <span className="sync-icon"><Rocket size={18} /></span>
              Run Global Sync
            </h3>
          </div>
          <p className="sync-description">
            Deep scan the entire Google Drive structure to add new files and remove dead links across all programs.
          </p>
          <button 
            className="btn-upload-submit" 
            style={{ 
              background: isGlobalSyncing ? '#64748b' : '#3b82f6', 
              opacity: isGlobalSyncing ? 0.7 : 1
            }}
            onClick={handleGlobalSync}
            disabled={isGlobalSyncing}
          >
            {isGlobalSyncing ? (
              <>
                <Loader size={18} style={{ animation: 'adminSpin 1s linear infinite' }} /> 
                Scanning entire Google Drive...
              </>
            ) : (
              <>
                <Rocket size={18} /> 
                Run Global Sync
              </>
            )}
          </button>
          
          {syncReport && (
            <div className="sync-report">
              <div className="sync-report-header">
                <BarChart3 size={20} /> Sync Report
              </div>
              {syncReport.added.length === 0 && syncReport.removed.length === 0 ? (
                <p className="sync-report-uptodate">
                  <CheckCircle size={16} /> No changes needed. Everything is up to date.
                </p>
              ) : (
                <>
                  {syncReport.added.length > 0 && (
                    <div className="sync-report-section">
                      <h5 className="added"><Plus size={16} /> Added Files ({syncReport.added.length})</h5>
                      <ul>
                        {syncReport.added.map((name, i) => <li key={i}>{name}</li>)}
                      </ul>
                    </div>
                  )}
                  {syncReport.removed.length > 0 && (
                    <div className="sync-report-section">
                      <h5 className="removed"><Minus size={16} /> Removed Dead Links ({syncReport.removed.length})</h5>
                      <ul>
                        {syncReport.removed.map((name, i) => <li key={i}>{name}</li>)}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
        )}
        
        {/* Drive Browser */}
        <div className="admin-card">
          <div className="card-header">
            <h3>Drive Destination</h3>
            
            {/* Breadcrumb */}
            <div className="admin-breadcrumb">
              {pathHistory.map((segment, index) => (
                <React.Fragment key={segment.id}>
                  {index > 0 && (
                    <span className="breadcrumb-separator">
                      <ChevronRight size={14} />
                    </span>
                  )}
                  <span 
                    className={`breadcrumb-segment ${index === pathHistory.length - 1 ? 'current' : ''}`}
                    onClick={() => handleBreadcrumbClick(index)}
                  >
                    {index === 0 && <FolderOpen size={15} />}
                    {resolveName(segment.name)}
                  </span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Folder List */}
          <div className="folder-list-container">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentFolderId}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className="folder-list-motion"
              >
                {folders.length > 0 ? (
                  <div className="folder-list">
                    {folders.map(folder => (
                      <div 
                        key={folder.id} 
                        onClick={() => handleFolderClick(folder.id, folder.name)}
                        className="folder-list-item"
                      >
                        <div className="folder-list-icon">
                          <FolderOpen size={20} />
                        </div>
                        <span className="folder-list-name">{resolveName(folder.name)}</span>
                        <span className="folder-list-chevron">
                          <ChevronRight size={18} />
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="folder-empty-state">
                    <div className="folder-empty-icon">
                      <UploadCloud size={26} />
                    </div>
                    <p className="folder-empty-title">You've reached the end</p>
                    <p className="folder-empty-subtitle">
                      No subfolders here. You can upload files to this directory.
                    </p>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Upload Section */}
        <div className="admin-card">
          <h3>Upload File</h3>
          
          <form onSubmit={handleUpload} className="admin-upload-form">
            
            <div className="input-group full-width">
              <label>Upload Destination</label>
              {isStreamlinedUser ? (
                <div className="locked-destination">
                  <Lock size={16} /> Locked to Community Notes
                </div>
              ) : (
                <select 
                  value={uploadDestination} 
                  onChange={(e) => setUploadDestination(e.target.value)} 
                  className="custom-select"
                >
                  <option value="Official Notes">Official Subject Notes (Teacher/Admin)</option>
                  <option value="Community Notes">Community Notes (Contributors)</option>
                </select>
              )}
            </div>

            <div className="input-group full-width">
              <label>Custom Display Name (Optional)</label>
              <input 
                type="text" 
                placeholder="e.g. Unit 1 Complete Notes (Leave blank to use original file name)" 
                value={fileName} 
                onChange={(e) => setFileName(e.target.value)}
                className="custom-input"
              />
            </div>

            {/* Drop Zone / File Preview */}
            {!file ? (
              <div 
                className={`custom-drop-zone ${isDragging ? 'dragging' : ''}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <input 
                  ref={fileInputRef}
                  id="file-upload"
                  type="file" 
                  accept=".pdf" 
                  onChange={handleFileSelect}
                />
                <div className="drop-zone-content">
                  <div className="drop-zone-icon">
                    <UploadCloud size={24} />
                  </div>
                  <span className="drop-zone-text">Drag & drop your PDF here, or click to browse</span>
                  <span className="drop-zone-hint">Supports PDF files up to 10MB</span>
                </div>
              </div>
            ) : (
              <div className="file-preview-chip">
                <div className="file-preview-icon">
                  <File size={20} />
                </div>
                <div className="file-preview-info">
                  <span className="file-preview-name">{file.name}</span>
                  <span className="file-preview-size">{formatFileSize(file.size)}</span>
                </div>
                <button 
                  type="button" 
                  className="file-preview-remove"
                  onClick={handleRemoveFile}
                >
                  <X size={16} />
                </button>
              </div>
            )}

            <button type="submit" className="btn-upload-submit">
              <UploadCloud size={18} /> Upload to ForenSync
            </button>

            {statusText && (
              <div className={`status-banner ${statusType}`}>
                <span className="status-icon">{renderStatusIcon()}</span>
                {statusText}
              </div>
            )}
            
          </form>
        </div>

      </div>
      ) : (
        <div className="ingestion-container">
          <div className="ingestion-header">
            <h2><FileText size={24} color="#3b82f6" /> Document Ingestion Pipeline</h2>
            <p>Upload official university Syllabus or Exam Date PDFs. The Gemini AI engine will perfectly extract and securely bind them to the relational database in real-time.</p>
          </div>

          {isPreviewMode ? (
            <div className="preview-container admin-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#f59e0b', margin: 0 }}>
                  <CheckCircle size={22} /> Review & Edit Extracted Data
                </h3>
                <button 
                  onClick={() => setPreviewViewMode(previewViewMode === 'human' ? 'json' : 'human')}
                  className="btn-setting-minimal"
                  style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.85rem' }}
                >
                  <FileText size={16} /> {previewViewMode === 'human' ? "Edit Raw JSON" : "Show Human View"}
                </button>
              </div>

              {collisionSemesters && collisionSemesters.length > 0 && (
                <div style={{ background: 'rgba(239, 68, 68, 0.1)', borderLeft: '4px solid #ef4444', padding: '15px', borderRadius: '4px', marginBottom: '20px' }}>
                  <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#ef4444', margin: '0 0 5px 0' }}>
                    <ShieldAlert size={18} /> Overwrite Warning
                  </h4>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>
                    Syllabus or Exam data already exists for <strong>{collisionSemesters.join(', ')}</strong>. Saving will merge and update the existing records, keeping any manual edits.
                  </p>
                </div>
              )}
              
              {previewViewMode === 'human' ? (
                <div className="human-readable-preview" style={{ maxHeight: '500px', overflowY: 'auto', paddingRight: '10px' }}>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '15px', fontSize: '0.95rem' }}>
                    Gemini AI has parsed the document into the following structured data. Click "Edit Raw JSON" in the top right to make corrections.
                  </p>
                  
                  {(() => {
                    try {
                      const data = JSON.parse(previewText);
                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                          {data.syllabus && Object.keys(data.syllabus).length > 0 && (
                            <div>
                              <h4 style={{ color: '#3b82f6', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', marginBottom: '15px' }}>Syllabus Subjects</h4>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                                {Object.values(data.syllabus).map((subj, idx) => (
                                  <div key={idx} style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <strong style={{ color: '#e2e8f0', display: 'block', fontSize: '1.05rem', marginBottom: '5px' }}>{subj.name || 'Unknown Subject'}</strong>
                                    <div style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'grid', gridTemplateColumns: '80px 1fr', gap: '4px' }}>
                                      <span>Semester:</span> <strong style={{ color: '#f59e0b' }}>{subj.semester || 'N/A'}</strong>
                                      <span>Credits:</span> <span style={{ color: '#e2e8f0' }}>{subj.credits || 'N/A'}</span>
                                      <span>Teacher:</span> <span style={{ color: '#e2e8f0' }}>{subj.teacherName || 'TBA'}</span>
                                      <span>Type:</span> <span style={{ color: '#e2e8f0' }}>{subj.type || 'N/A'}</span>
                                      <span>Units:</span> <span style={{ color: '#e2e8f0' }}>{subj.units ? subj.units.length : 0} found</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          
                          {data.exams && Object.keys(data.exams).length > 0 && (
                            <div>
                              <h4 style={{ color: '#10b981', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '8px', marginBottom: '15px' }}>Exam Schedules</h4>
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '15px' }}>
                                {Object.values(data.exams).map((exam, idx) => (
                                  <div key={idx} style={{ background: 'rgba(15, 23, 42, 0.6)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                    <strong style={{ color: '#e2e8f0', display: 'block', fontSize: '1.05rem', marginBottom: '5px' }}>{exam.subjectName || 'Unknown Exam'}</strong>
                                    <div style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'grid', gridTemplateColumns: '80px 1fr', gap: '4px' }}>
                                      <span>Semester:</span> <strong style={{ color: '#f59e0b' }}>{exam.semester || 'N/A'}</strong>
                                      <span>Date:</span> <span style={{ color: '#e2e8f0' }}>{exam.date || 'TBA'}</span>
                                      <span>Time:</span> <span style={{ color: '#e2e8f0' }}>{exam.time || 'TBA'}</span>
                                      <span>Type:</span> <span style={{ color: '#e2e8f0' }}>{exam.type || 'N/A'}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    } catch (e) {
                      return <div style={{ color: '#ef4444' }}>Invalid JSON preview. Please switch to "Edit Raw JSON" to fix the syntax.</div>;
                    }
                  })()}
                </div>
              ) : (
                <>
                  <p style={{ color: 'var(--text-secondary)', marginBottom: '10px', fontSize: '0.95rem' }}>
                    You can freely edit the text, dates, or teacher names in the JSON structure below before granting final approval. Make sure the JSON remains valid.
                  </p>
                  <textarea 
                    className="json-editor" 
                    value={previewText} 
                    onChange={(e) => setPreviewText(e.target.value)}
                    spellCheck="false"
                  ></textarea>
                </>
              )}

              <div className="preview-actions" style={{ display: 'flex', gap: '15px', marginTop: '20px' }}>
                <button 
                  className="btn-upload-submit" 
                  style={{ flex: 2, background: '#10b981' }} 
                  onClick={handleSaveDocument}
                  disabled={isSaving}
                >
                  {isSaving ? <Loader size={18} className="spin" /> : "Approve & Save to Database"}
                </button>
                <button 
                  className="btn-upload-submit" 
                  style={{ flex: 1, background: 'transparent', border: '1px solid #ef4444', color: '#ef4444' }} 
                  onClick={handleDiscard}
                  disabled={isSaving}
                >
                  Discard
                </button>
              </div>

              {ingestMessage && (
                <div className={`ingest-message ${ingestMessage.type === 'success' ? 'success' : 'error'}`} style={{ marginTop: '15px' }}>
                  {ingestMessage.type === 'success' ? <CheckCircle size={20} /> : <ShieldAlert size={20} />}
                  {ingestMessage.text}
                </div>
              )}
            </div>
          ) : (
            <div className="ingestion-grid">
              <div className="ingest-card">
                <h3>1. Target Destination</h3>
                <div className="form-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>TARGET PROGRAM</label>
                  <select className="custom-select" value={ingestProgram} onChange={(e) => setIngestProgram(e.target.value)} style={{ marginTop: '8px' }}>
                    <option value="btech-mtech-cybersecurity">B.Tech-M.Tech Cybersecurity</option>
                    <option value="bsc-msc-forensic">B.Sc-M.Sc Forensic Science</option>
                  </select>
                </div>
                <div className="form-group" style={{ marginTop: '15px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>TARGET YEAR / SEMESTER</label>
                  <select className="custom-select" value={ingestSemester} onChange={(e) => setIngestSemester(e.target.value)} style={{ marginTop: '8px' }}>
                    <option value="year-1">Year 1 (Semesters 1 & 2)</option>
                    <option value="year-2">Year 2 (Semesters 3 & 4)</option>
                    <option value="year-3">Year 3 (Semesters 5 & 6)</option>
                    <option value="year-4">Year 4 (Semesters 7 & 8)</option>
                    <option value="year-5">Year 5 (Semesters 9 & 10)</option>
                  </select>
                </div>
              </div>

              <div className="ingest-card">
                <h3>2. Document Context</h3>
                <div className="form-group">
                  <label style={{ fontSize: '0.85rem', fontWeight: '600', color: 'var(--text-secondary)' }}>WHAT DATA DOES THIS DOCUMENT CONTAIN?</label>
                  <select className="custom-select" value={ingestDocType} onChange={(e) => setIngestDocType(e.target.value)} style={{ marginTop: '8px' }}>
                    <option value="both">Both (Syllabus & Exams)</option>
                    <option value="syllabus">Syllabus Details Only</option>
                    <option value="exams">Exam Schedule Only</option>
                  </select>
                </div>
              </div>

              <div className="ingest-card full-width">
                <h3>3. Neural Extraction Upload</h3>
                <div className="upload-zone">
                  <input type="file" id="ingest-file-upload" accept=".pdf,image/*" onChange={handleIngestFileChange} />
                  <label htmlFor="ingest-file-upload" className="upload-label">
                    <UploadCloud size={40} color="#94a3b8" />
                    <span>{ingestFile ? ingestFile.name : "Drag & Drop or Click to Browse PDF/Image"}</span>
                  </label>
                </div>
                
                <button 
                  className="ingest-btn" 
                  disabled={ingesting || !ingestFile} 
                  onClick={handleIngest}
                >
                  {ingesting ? <><Loader size={18} className="spin" /> Processing via Gemini AI...</> : "Start AI Extraction"}
                </button>

                {ingestMessage && (
                  <div className={`ingest-message ${ingestMessage.type === 'success' ? 'success' : 'error'}`} style={{ marginTop: '15px' }}>
                    {ingestMessage.type === 'success' ? <CheckCircle size={20} /> : <ShieldAlert size={20} />}
                    {ingestMessage.text}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminConsole;