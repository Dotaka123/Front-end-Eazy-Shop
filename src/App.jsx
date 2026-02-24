import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import './App.css';

// API Configuration
const API_URL = 'https://back-end-eazy-shop.onrender.com/api';

// ==================== CONTEXT ====================

const AuthContext = React.createContext();

const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(() => {
    const token = localStorage.getItem('authToken');
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return { token, user: token ? user : null };
  });

  const login = (token, user) => {
    localStorage.setItem('authToken', token);
    localStorage.setItem('currentUser', JSON.stringify(user));
    setAuth({ token, user });
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('currentUser');
    setAuth({ token: null, user: null });
  };

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => React.useContext(AuthContext);

// ==================== AUTH PAGES ====================

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

      if (res.ok) {
        login(data.token, data.user);
        navigate('/dashboard');
      } else {
        setError(data.error || 'Login failed');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>🛍️ ShopHub</h1>
        <h2>Connexion</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>
        </form>
        <p>
          Pas encore inscrit? <a href="/register">S'inscrire</a>
        </p>
      </div>
    </div>
  );
};

const RegisterPage = () => {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('user');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password, role })
      });

      const data = await res.json();

      if (res.ok) {
        login(data.token, data.user);
        navigate('/dashboard');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('Error: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>🛍️ ShopHub</h1>
        <h2>Inscription</h2>
        {error && <div className="alert alert-error">{error}</div>}
        <form onSubmit={handleRegister}>
          <input
            type="text"
            placeholder="Nom d'utilisateur"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="user">Acheteur</option>
            <option value="seller">Vendeur</option>
          </select>
          <button type="submit" disabled={loading} className="btn-primary">
            {loading ? 'Inscription...' : "S'inscrire"}
          </button>
        </form>
        <p>
          Déjà inscrit? <a href="/login">Se connecter</a>
        </p>
      </div>
    </div>
  );
};

// ==================== MAIN DASHBOARD ====================

const Dashboard = () => {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('marketplace');

  if (!auth.user) {
    return <Navigate to="/login" />;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="dashboard">
      <nav className="navbar">
        <div className="nav-brand">🛍️ ShopHub</div>
        <div className="nav-tabs">
          <button
            className={`tab-btn ${activeTab === 'marketplace' ? 'active' : ''}`}
            onClick={() => setActiveTab('marketplace')}
          >
            Marketplace
          </button>
          {(auth.user.role === 'seller' || auth.user.role === 'admin') && (
            <button
              className={`tab-btn ${activeTab === 'seller' ? 'active' : ''}`}
              onClick={() => setActiveTab('seller')}
            >
              Espace Vendeur
            </button>
          )}
        </div>
        <div className="nav-user">
          <span>{auth.user.username}</span>
          <button onClick={handleLogout} className="btn-logout">Déconnexion</button>
        </div>
      </nav>

      <div className="dashboard-content">
        {activeTab === 'marketplace' && <MarketplaceTab />}
        {activeTab === 'seller' && <SellerTab />}
      </div>
    </div>
  );
};

const MarketplaceTab = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/products`);
      const data = await res.json();
      setProducts(data);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Chargement...</div>;

  return (
    <div className="marketplace">
      <h2>📦 Produits Disponibles</h2>
      <div className="products-grid">
        {products.length === 0 ? (
          <p>Aucun produit disponible</p>
        ) : (
          products.map((product) => (
            <ProductCard key={product._id} product={product} />
          ))
        )}
      </div>
    </div>
  );
};

const ProductCard = ({ product }) => {
  const { auth } = useAuth();
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const handleReport = async () => {
    if (!auth.user) {
      alert('Veuillez vous connecter d\'abord');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/reports/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${auth.token}`
        },
        body: JSON.stringify({
          type: 'product',
          targetId: product._id,
          reason: reportReason
        })
      });

      if (res.ok) {
        alert('Produit signalé');
        setShowReport(false);
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="product-card">
      {product.images[0] && (
        <img
          src={`http://localhost:5000/uploads/${product.images[0]}`}
          alt={product.title}
          className="product-image"
        />
      )}
      <h3>{product.title}</h3>
      <p className="product-price">{product.price} MAD</p>
      <p className="product-seller">Par: {product.seller?.username}</p>
      <button onClick={() => setShowReport(!showReport)} className="btn-secondary">
        Signaler
      </button>
      {showReport && (
        <div className="report-form">
          <input
            type="text"
            placeholder="Raison du signalement"
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
          />
          <button onClick={handleReport} className="btn-primary">Signaler</button>
          <button onClick={() => setShowReport(false)} className="btn-secondary">Annuler</button>
        </div>
      )}
    </div>
  );
};

const SellerTab = () => {
  const { auth } = useAuth();
  const [kycStatus, setKycStatus] = useState(null);
  const [myProducts, setMyProducts] = useState([]);
  const [showKYCForm, setShowKYCForm] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);

  useEffect(() => {
    checkKYCStatus();
    fetchMyProducts();
  }, []);

  const checkKYCStatus = async () => {
    try {
      const res = await fetch(`${API_URL}/kyc/status`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
      });
      const data = await res.json();
      setKycStatus(data.kycStatus);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const fetchMyProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/my-products`, {
        headers: { 'Authorization': `Bearer ${auth.token}` }
      });
      const data = await res.json();
      setMyProducts(data);
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="seller-area">
      <div className="kyc-section">
        <h2>✓ Vérification d'Identité (KYC)</h2>
        <div className={`kyc-status ${kycStatus}`}>
          {kycStatus === 'pending' && '⏳ En attente'}
          {kycStatus === 'approved' && '✅ Approuvé'}
          {kycStatus === 'rejected' && '❌ Rejeté'}
        </div>
        {kycStatus !== 'approved' && (
          <button onClick={() => setShowKYCForm(true)} className="btn-primary">
            Soumettre KYC
          </button>
        )}
        {showKYCForm && <KYCForm onClose={() => setShowKYCForm(false)} onSubmit={checkKYCStatus} />}
      </div>

      {kycStatus === 'approved' && (
        <div className="products-section">
          <h2>📦 Mes Produits</h2>
          <button onClick={() => setShowProductForm(true)} className="btn-primary">
            Ajouter un Produit
          </button>
          <div className="products-grid">
            {myProducts.map((product) => (
              <div key={product._id} className="product-card">
                <h3>{product.title}</h3>
                <p>{product.price} MAD</p>
                <span className={`status-badge ${product.status}`}>{product.status}</span>
              </div>
            ))}
          </div>
          {showProductForm && <ProductForm onClose={() => setShowProductForm(false)} onSubmit={fetchMyProducts} />}
        </div>
      )}
    </div>
  );
};

const KYCForm = ({ onClose, onSubmit }) => {
  const { auth } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    idType: 'passport',
    idNumber: '',
  });
  const [idPhoto, setIdPhoto] = useState(null);
  const [proofOfAddress, setProofOfAddress] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    if (idPhoto) data.append('idPhoto', idPhoto);
    if (proofOfAddress) data.append('proofOfAddress', proofOfAddress);

    try {
      const res = await fetch(`${API_URL}/kyc/submit`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${auth.token}` },
        body: data
      });

      if (res.ok) {
        alert('KYC soumis');
        onClose();
        onSubmit();
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <h3>Vérification d'Identité</h3>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Prénom"
            value={formData.firstName}
            onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
            required
          />
          <input
            type="text"
            placeholder="Nom"
            value={formData.lastName}
            onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
            required
          />
          <select
            value={formData.idType}
            onChange={(e) => setFormData({ ...formData, idType: e.target.value })}
          >
            <option value="passport">Passeport</option>
            <option value="national_id">Carte d'Identité</option>
            <option value="driving_license">Permis de Conduire</option>
          </select>
          <input
            type="text"
            placeholder="Numéro du Document"
            value={formData.idNumber}
            onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
            required
          />
          <label>Photo du Document
            <input
              type="file"
              onChange={(e) => setIdPhoto(e.target.files[0])}
              required
            />
          </label>
          <label>Preuve de Domicile
            <input
              type="file"
              onChange={(e) => setProofOfAddress(e.target.files[0])}
              required
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn-primary">Soumettre</button>
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const ProductForm = ({ onClose, onSubmit }) => {
  const { auth } = useAuth();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    category: ''
  });
  const [images, setImages] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = new FormData();
    Object.keys(formData).forEach(key => {
      data.append(key, formData[key]);
    });
    images.forEach(image => {
      data.append('images', image);
    });

    try {
      const res = await fetch(`${API_URL}/products/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${auth.token}` },
        body: data
      });

      if (res.ok) {
        alert('Produit uploadé');
        onClose();
        onSubmit();
      }
    } catch (error) {
      console.error('Error:', error);
    }
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <h3>Ajouter un Produit</h3>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Titre"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            required
          />
          <textarea
            placeholder="Description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
          <input
            type="number"
            placeholder="Prix (MAD)"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            required
          />
          <select
            value={formData.category}
            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
            required
          >
            <option value="">Sélectionner catégorie</option>
            <option value="electronics">Électronique</option>
            <option value="clothing">Vêtements</option>
            <option value="home">Maison</option>
            <option value="other">Autre</option>
          </select>
          <label>Images
            <input
              type="file"
              multiple
              onChange={(e) => setImages(Array.from(e.target.files))}
              required
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn-primary">Soumettre</button>
            <button type="button" onClick={onClose} className="btn-secondary">Annuler</button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== MAIN APP ====================

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}
