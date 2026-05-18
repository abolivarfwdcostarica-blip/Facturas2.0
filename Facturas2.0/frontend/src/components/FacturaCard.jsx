import React from 'react';

export default function FacturaCard({ factura }) {
  const { proveedor, fecha, numeroFactura, subtotal, impuestos, total, createdAt } = factura;

  const formatDate = (dateString) => {
    if (!dateString) return 'Fecha Desconocida';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount || 0);
  };

  return (
    <div className="factura-card">
      <div className="card-header">
        <h3 className="proveedor">{proveedor || 'Proveedor Desconocido'}</h3>
        <span className="badge">Procesada</span>
      </div>
      
      <div className="card-body">
        <div className="info-row">
          <span className="label">Nº Factura</span>
          <span className="value">{numeroFactura || 'N/A'}</span>
        </div>
        <div className="info-row">
          <span className="label">Fecha Emisión</span>
          <span className="value">{formatDate(fecha)}</span>
        </div>
        
        <div className="divider"></div>
        
        <div className="amounts">
          <div className="amount-row">
            <span>Subtotal</span>
            <span>{formatCurrency(subtotal)}</span>
          </div>
          <div className="amount-row">
            <span>Impuestos</span>
            <span>{formatCurrency(impuestos)}</span>
          </div>
          <div className="amount-row total">
            <span>Total</span>
            <span className="total-value">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
      
      <div className="card-footer">
        <small>Extraído con IA el {formatDate(createdAt)}</small>
      </div>
    </div>
  );
}
