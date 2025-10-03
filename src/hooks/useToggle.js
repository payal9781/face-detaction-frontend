// Custom hook for toggle state management
import { useState, useCallback } from 'react';

export const useToggle = (initialValue = false) => {
  const [value, setValue] = useState(initialValue);

  const toggle = useCallback(() => {
    setValue(prev => !prev);
  }, []);

  const setTrue = useCallback(() => {
    setValue(true);
  }, []);

  const setFalse = useCallback(() => {
    setValue(false);
  }, []);

  const setToggle = useCallback((newValue) => {
    setValue(typeof newValue === 'function' ? newValue(value) : newValue);
  }, [value]);

  return {
    value,
    toggle,
    setTrue,
    setFalse,
    setToggle
  };
};
