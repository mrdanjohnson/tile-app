import React, { useRef, useEffect } from 'react';

interface SecurePasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  className?: string;
  autoFocus?: boolean;
  disabled?: boolean;
}

export const SecurePasswordInput: React.FC<SecurePasswordInputProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Password",
  className = "",
  autoFocus = false,
  disabled = false
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value);
  };

  return (
    <form onSubmit={handleSubmit} autoComplete="off" noValidate>
      <input
        ref={inputRef}
        type="password"
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        className={className}
        disabled={disabled}
        autoComplete="new-password"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck="false"
        data-form-type="password"
        // Security attributes
        data-lpignore="true" // Ignore LastPass
        data-1p-ignore="true" // Ignore 1Password
        data-bwignore="true" // Ignore Bitwarden
      />
    </form>
  );
};