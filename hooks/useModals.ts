
import { useState, useCallback } from 'react';

interface ModalState {
  [key: string]: boolean;
}

interface ModalDataState {
  [key: string]: any;
}

export const useModals = () => {
  const [modals, setModals] = useState<ModalState>({});
  const [modalData, setModalData] = useState<ModalDataState>({});

  const open = useCallback((name: string, data?: any) => {
    setModals(prev => ({ ...prev, [name]: true }));
    if (data !== undefined) {
      setModalData(prev => ({ ...prev, [name]: data }));
    }
  }, []);

  const close = useCallback((name: string) => {
    setModals(prev => ({ ...prev, [name]: false }));
    setModalData(prev => ({ ...prev, [name]: null }));
  }, []);

  const isOpen = useCallback((name: string) => {
    return modals[name] ?? false;
  }, [modals]);

  const getData = useCallback(<T = any>(name: string): T | null => {
    return (modalData[name] as T) ?? null;
  }, [modalData]);

  const setData = useCallback((name: string, data: any) => {
    setModalData(prev => ({ ...prev, [name]: data }));
  }, []);

  return { open, close, isOpen, getData, setData };
};
