import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'framer-motion';
import { fetchWithRetry } from '../utils/fetchWithRetry';
import './SemesterSelect.css';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

function SemesterSelect() {
  const navigate = useNavigate();
  const { programId } = useParams();
  const [selectedCourse, setSelectedCourse] = useState(programId || 'btech-mtech-cybersecurity');
  const [semesters, setSemesters] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (programId && programId !== selectedCourse) {
      setSelectedCourse(programId);
    }
  }, [programId]);

  // Fetch data when component loads or programId changes
  useEffect(() => {
    const controller = new AbortController();
    const cacheKey = `forensync_semesters_${selectedCourse}`;
    let hasCached = false;

    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSemesters(parsed);
          setIsLoading(false);
          hasCached = true;
        }
      }
    } catch {
      // Ignore malformed cache
    }

    const fetchSemesters = async () => {
      if (!hasCached) setIsLoading(true);
      setError(null);

      try {
        const response = await fetchWithRetry(`${API_BASE_URL}/db/programs/${selectedCourse}/semesters`, { signal: controller.signal });
        
        if (!response.ok) {
          throw new Error("Failed to fetch semester data from the server.");
        }
        
        const data = await response.json();
        setSemesters(data);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch {
          // Ignore storage quota errors
        }
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (!hasCached) setError(err.message || "An unknown error occurred.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchSemesters();
    return () => controller.abort();
  }, [selectedCourse]);

  const formatTitle = (id) => {
    if (id === 'btech-mtech-cybersecurity') return 'B.Tech - M.Tech (Cyber Security)';
    if (id === 'bsc-msc-forensic') return 'B.Sc. - M.Sc. Forensic Science';
    if (id === 'msc-fs') return 'M.Sc. Forensic Science';
    return 'University Program';
  };

  return (
    <div className="semester-dashboard">
      
      
      <div className="breadcrumb" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span onClick={() => navigate('/syllabus')} className="crumb-link" style={{ cursor: 'pointer' }}>Programs</span> 
        <span className="separator">/</span> 
        <span className="current-page">{formatTitle(selectedCourse)}</span>
      </div>

      
      <div className="semester-hero-section">
        <div className="hero-content">
          <div className="hero-header-row responsive-header">
            <h1>{formatTitle(selectedCourse)}</h1>
            <button className="back-btn" onClick={() => navigate('/syllabus')}>
              <ArrowLeft size={20} />
            </button>
          </div>
          
          <div className="stats-row">
            <span>{semesters.length} Semesters</span>
            <span>42 Subjects</span> 
          </div>
        </div>
      </div>

      
      <div className="section-title">
        <div className="blue-line"></div>
        <h2>Select Semester</h2>
      </div>

      
      {isLoading ? (
        <div className="loading-message" style={{ padding: '2rem', color: '#64748b' }}>
          Loading semesters...
        </div>
      ) : error ? (
        <div className="error-message" style={{ padding: '2rem', color: '#b91c1c' }}>
          Error: {error}
        </div>
      ) : (
        <div className="semester-grid">
          {semesters.map((sem, index) => (
            <motion.div 
              key={sem.id} 
              className="semester-card"
              onClick={() => navigate(`/syllabus/${selectedCourse}/${sem.id}`)} 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: index * 0.1, ease: 'easeOut' }}
            >
              <div className="sem-number">{sem.id.replace('sem-', '')}</div>
              <h3>{sem.name}</h3>
              <p>{sem.desc}</p>
            </motion.div>
          ))}
        </div>
      )}

    </div>
  );
}

export default SemesterSelect;