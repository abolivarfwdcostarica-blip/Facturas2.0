import { useState, useEffect } from 'react';
import FacturaCard from './components/FacturaCard';
import './index.css';

function App() {
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchFacturas = async () => {
    try {
      const response = await fetch('http://localhost:3000/api/facturas');
      const data = await response.json();
      setFacturas(data);
    } catch (error) {
      console.error('Error fetching facturas:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacturas();
    // Refrescar cada 10 segundos para ver si hay nuevas
    const interval = setInterval(fetchFacturas, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="app-container">
      <header className="header">
        <h1>AI Invoice Processor</h1>
        <p>Monitoreo en tiempo real de facturas extraídas con Gemini</p>
      </header>

      <main className="content">
        {loading ? (
          <div className="loader">Cargando facturas...</div>
        ) : facturas.length === 0 ? (
          <div className="empty-state">
            <p>No se han encontrado facturas procesadas aún.</p>
            <p>Sube un archivo a tu carpeta de Google Drive para comenzar.</p>
          </div>
        ) : (
          <div className="facturas-grid">
            {facturas.map((factura) => (
              <FacturaCard key={factura.id} factura={factura} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
