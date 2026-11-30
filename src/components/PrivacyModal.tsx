import React from 'react';
import { X, ShieldCheck, ExternalLink } from 'lucide-react';

interface PrivacyModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyModal: React.FC<PrivacyModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-[#092b19] border-2 border-amber-500/50 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-amber-900/60 bg-[#062113]">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold font-deck text-amber-200">
                Política de Privacidad
              </h2>
              <p className="text-[11px] text-emerald-200/70">
                CartasRC · Rocaman
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-emerald-300/70 hover:text-amber-200 hover:bg-emerald-900/40 rounded-lg transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-3.5 overflow-y-auto text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p>
            <strong className="text-amber-200">1. Datos en tu dispositivo:</strong> CartasRC no requiere cuentas ni envía tus partidas a servidores propios. Marcadores, perfiles e historial se guardan únicamente en tu dispositivo (<code>localStorage</code>).
          </p>
          <p>
            <strong className="text-amber-200">2. Publicidad (Google AdMob):</strong> La app Android usa Google AdMob (banner, vídeos con recompensa opcionales e intersticiales). AdMob puede utilizar el identificador de publicidad del dispositivo y datos técnicos según tu consentimiento RGPD (UMP).
          </p>
          <p>
            <strong className="text-amber-200">3. Permisos:</strong> Solo utiliza acceso a Internet para cargar anuncios y mantiene la pantalla activa durante la partida. No accede a cámara, ubicación ni contactos.
          </p>
          <p>
            <strong className="text-amber-200">4. Contacto:</strong>{' '}
            <a
              href="https://rocaman.vercel.app/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 underline inline-flex items-center gap-1"
            >
              rocaman.vercel.app <ExternalLink className="w-3 h-3" />
            </a>
          </p>

          <div className="pt-2 flex items-center justify-between gap-2 border-t border-amber-900/40">
            <a
              href="/privacidad.html"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-emerald-300 hover:text-emerald-200 underline inline-flex items-center gap-1"
            >
              <span>Abrir página pública</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold rounded-xl text-xs cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
