import { createContext, lazy, Suspense, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { BrowserRouter, HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ContentProvider, useContent, ss } from './lib/content';
import { prefs } from './lib/prefs';
import Loader from './components/ui/Loader';
import Home from './components/home/Home';

const Editor = lazy(() => import('./components/editor/Editor'));
const ReadMode = lazy(() => import('./components/read/ReadMode'));
const Admin = lazy(() => import('./components/admin/Admin'));
const Cinema = lazy(() => import('./components/cinema/Cinema'));
const Formats = lazy(() => import('./components/read/Formats'));
const Blank = () => <div className="desk" />;
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter;

const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);

function ToastHost({ children }) {
  const [list, setList] = useState([]);
  const id = useRef(0);
  const push = useCallback((msg) => {
    const k = ++id.current;
    setList((l) => [...l.slice(-2), { k, msg }]);
    setTimeout(() => setList((l) => l.filter((x) => x.k !== k)), 2400);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-wrap" aria-live="polite">
        <AnimatePresence>
          {list.map((t) => (
            <motion.div key={t.k} className="toast" initial={{ opacity: 0, y: 12, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -6, scale: 0.98 }} transition={{ type: 'spring', bounce: 0, duration: 0.35 }}>
              {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

function Meta() {
  const { content } = useContent();
  useEffect(() => {
    prefs.init(content.settings);
    if (content.settings?.siteTitle) document.title = content.settings.siteTitle;
    const d = document.querySelector('meta[name="description"]');
    if (d && content.settings?.metaDescription) d.setAttribute('content', content.settings.metaDescription);
  }, [content.settings]);
  return null;
}

function Public({ children }) {
  const [booted, setBooted] = useState(() => ss.get('takes.booted') === '1');
  return (
    <>
      {children}
      <AnimatePresence>{!booted && <Loader key="loader" onDone={() => { ss.set('takes.booted', '1'); setBooted(true); }} />}</AnimatePresence>
    </>
  );
}

export default function App() {
  return (
    <ContentProvider>
      <Meta />
      <ToastHost>
        <Router>
          <Routes>
            <Route path="/" element={<Public><Home /></Public>} />
            <Route path="/edit/:id" element={<Public><Suspense fallback={<Blank />}><Editor /></Suspense></Public>} />
            <Route path="/read" element={<Suspense fallback={<Blank />}><ReadMode /></Suspense>} />
            <Route path="/read/:style" element={<Suspense fallback={<Blank />}><Formats /></Suspense>} />
            <Route path="/cinema" element={<Suspense fallback={<div className="cinema" />}><Cinema /></Suspense>} />
            <Route path="/admin/*" element={<Suspense fallback={<div className="adm-boot" />}><Admin /></Suspense>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </ToastHost>
    </ContentProvider>
  );
}
