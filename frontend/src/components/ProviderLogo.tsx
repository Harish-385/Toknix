interface ProviderLogoProps {
  provider: string;
  size?: "sm" | "md";
}

export function ProviderLogo({ provider, size = "md" }: ProviderLogoProps) {
  const key = provider.toLowerCase();
  const box = size === "sm" ? "h-6 w-6 rounded-md" : "h-7 w-7 rounded-md";
  const icon = size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4";
  const baseBox = `${box} inline-flex items-center justify-center border border-[#2B2E33] bg-[#1E2024] shrink-0`;

  if (key.includes("openai")) {
    return (
      <span className={`${baseBox} text-[#F4F5F6]`} title="OpenAI">
        <svg viewBox="0 0 24 24" className={icon} fill="currentColor">
          <path d="M22.28 9.82a5.98 5.98 0 0 0-.51-4.91 6.05 6.05 0 0 0-6.51-2.9A6.07 6.07 0 0 0 10.7 0a6.05 6.05 0 0 0-5.77 4.18 5.99 5.99 0 0 0-3.99 2.9 6.05 6.05 0 0 0 .74 7.1 5.98 5.98 0 0 0 .51 4.91 6.05 6.05 0 0 0 6.51 2.9A5.99 5.99 0 0 0 13.26 24a6.06 6.06 0 0 0 5.77-4.2 5.99 5.99 0 0 0 4-2.9 6.05 6.05 0 0 0-.75-7.08ZM13.26 22.43a4.48 4.48 0 0 1-2.88-1.04l.14-.08 4.78-2.76a.78.78 0 0 0 .39-.68v-6.74l2.02 1.17a.07.07 0 0 1 .04.05v5.58a4.5 4.5 0 0 1-4.49 4.5Zm-9.66-4.13a4.47 4.47 0 0 1-.54-3.01l.14.08 4.78 2.76a.77.77 0 0 0 .78 0l5.84-3.37v2.33a.08.08 0 0 1-.03.06L9.74 19.95a4.5 4.5 0 0 1-6.14-1.65ZM2.34 7.89a4.49 4.49 0 0 1 2.37-1.97V11.6a.77.77 0 0 0 .39.68l5.81 3.35-2.02 1.17a.08.08 0 0 1-.07 0l-4.83-2.79a4.5 4.5 0 0 1-1.65-6.12Zm16.6 3.86-5.83-3.39 2.02-1.16a.08.08 0 0 1 .07 0l4.83 2.79a4.5 4.5 0 0 1-.7 8.12v-5.68a.79.79 0 0 0-.39-.68Zm2.01-3.02-.14-.09-4.77-2.78a.78.78 0 0 0-.79 0L9.41 9.23V6.9a.07.07 0 0 1 .03-.06l4.83-2.79a4.5 4.5 0 0 1 6.68 4.66ZM8.31 12.86l-2.02-1.16a.08.08 0 0 1-.04-.06V6.07a4.5 4.5 0 0 1 7.38-3.45l-.14.08-4.78 2.76a.78.78 0 0 0-.4.68v6.72Zm1.1-2.36 2.6-1.5 2.6 1.5v3l-2.6 1.5-2.6-1.5v-3Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("anthropic")) {
    return (
      <span className={`${baseBox} text-[#EAB54E]`} title="Anthropic">
        <svg viewBox="0 0 24 24" className={icon} fill="currentColor">
          <path d="M14.2 5h2.4L22 19h-2.45l-4.2-10.9L14.2 5ZM7.4 5h2.45l5.4 14h-2.45l-1.12-3.05H5.56L4.44 19H2L7.4 5Zm-1.05 8.85h4.54L8.62 7.7 6.35 13.85Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("google")) {
    return (
      <span className={baseBox} title="Google">
        <svg viewBox="0 0 24 24" className={icon}>
          <path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3Z" />
          <path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6C4.7 19.7 8.1 22 12 22Z" />
          <path fill="#FBBC05" d="M6.4 13.9c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7.5H3.1C2.4 8.9 2 10.4 2 12s.4 3.1 1.1 4.5l3.3-2.6Z" />
          <path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8C17 3.1 14.7 2 12 2 8.1 2 4.7 4.3 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("groq")) {
    return (
      <span className={`${baseBox} text-[#F97316]`} title="Groq">
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="11" r="4.8" />
          <path d="M16.8 11v4.4a3.6 3.6 0 0 1-3.6 3.6H10.5" strokeLinecap="round" />
        </svg>
      </span>
    );
  }

  if (key.includes("deepseek")) {
    return (
      <span className={`${baseBox} text-[#60A5FA]`} title="DeepSeek">
        <svg viewBox="0 0 24 24" className={icon} fill="currentColor">
          <path d="M4 13.5C4 9.4 7.6 6 12.2 6c3.8 0 6.8 2.2 7.8 5.5-.9-.7-2.1-.9-3.2-.5-1.1.4-2 1.3-2.5 2.4-.7 1.6-2.3 2.6-4.1 2.6-2.7 0-4.7-1.6-6.2-2.5Zm4.5 3.5c1.3.7 2.8 1 4.4 1 3.7 0 6.7-2.2 7.1-5.2-1 2.5-3.6 4.2-6.7 4.2-1.8 0-3.5-.5-4.8-1.4v1.4Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("mistral")) {
    return (
      <span className={baseBox} title="Mistral AI">
        <svg viewBox="0 0 24 24" className={icon}>
          <rect x="3" y="5" width="4" height="4" fill="#F97316" />
          <rect x="17" y="5" width="4" height="4" fill="#F97316" />
          <rect x="3" y="9" width="8" height="4" fill="#FB923C" />
          <rect x="13" y="9" width="8" height="4" fill="#FB923C" />
          <rect x="3" y="13" width="18" height="3.5" fill="#FACC15" />
          <rect x="3" y="16.5" width="4" height="3.5" fill="#EA580C" />
          <rect x="10" y="16.5" width="4" height="3.5" fill="#EA580C" />
          <rect x="17" y="16.5" width="4" height="3.5" fill="#EA580C" />
        </svg>
      </span>
    );
  }

  if (key.includes("xai")) {
    return (
      <span className={`${baseBox} text-[#F4F5F6]`} title="xAI">
        <svg viewBox="0 0 24 24" className={icon} fill="currentColor">
          <path d="M4.5 4h3.2l4.3 6 4.7-6h2.8l-6.1 7.7L20 20h-3.2l-4.7-6.5L7 20H4.2l6.5-8.2L4.5 4Z" />
        </svg>
      </span>
    );
  }

  if (key.includes("openrouter")) {
    return (
      <span className={`${baseBox} text-[#9CA3AF]`} title="OpenRouter">
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 7h6l4 10h6" />
          <path d="M4 17h6l4-10h6" />
          <polyline points="17 4 20 7 17 10" />
          <polyline points="17 14 20 17 17 20" />
        </svg>
      </span>
    );
  }

  if (key.includes("ollama")) {
    return (
      <span className={`${baseBox} text-[#F4F5F6]`} title="Ollama">
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 9V5.5A1.5 1.5 0 0 1 8.5 4h.2a1.5 1.5 0 0 1 1.4 1l.6 1.5h2.6l.6-1.5a1.5 1.5 0 0 1 1.4-1h.2A1.5 1.5 0 0 1 17 5.5V9" />
          <rect x="6" y="9" width="12" height="10" rx="5" />
          <circle cx="9.8" cy="13.5" r="0.9" fill="currentColor" />
          <circle cx="14.2" cy="13.5" r="0.9" fill="currentColor" />
        </svg>
      </span>
    );
  }

  if (key.includes("hugging")) {
    return (
      <span className={`${baseBox} text-[#EAB54E]`} title="Hugging Face">
        <svg viewBox="0 0 24 24" className={icon} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="8" />
          <circle cx="9.5" cy="10.5" r="0.9" fill="currentColor" />
          <circle cx="14.5" cy="10.5" r="0.9" fill="currentColor" />
          <path d="M9 14.5c1 1.2 2 1.7 3 1.7s2-.5 3-1.7" />
        </svg>
      </span>
    );
  }

  return (
    <span className={`${baseBox} text-[#C4F765] text-[10px] font-mono font-bold`}>
      {provider.slice(0, 2).toUpperCase()}
    </span>
  );
}
