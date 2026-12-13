import React from 'react';

export const UyanikEyeMark: React.FC<{className?: string}> = ({
  className = 'w-11 h-11',
}) => (
  <svg
    viewBox="0 0 64 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M5 24C12.5 11.5 22 6 32 6C42 6 51.5 11.5 59 24C51.5 36.5 42 42 32 42C22 42 12.5 36.5 5 24Z"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M15 24C20 16.5 26 13 32 13C38 13 44 16.5 49 24C44 31.5 38 35 32 35C26 35 20 31.5 15 24Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeOpacity="0.65"
    />
    <circle
      cx="32"
      cy="24"
      r="7.5"
      stroke="currentColor"
      strokeWidth="2.2"
    />
    <circle cx="32" cy="24" r="2.8" fill="currentColor" />
  </svg>
);

export const BreathingIcon: React.FC<{className?: string}> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M18 6V16M18 16C14 14 9 16 8 22C7.2 26.8 10 29 13.5 29C16 29 17 27 17 24.5V16M18 16C22 14 27 16 28 22C28.8 26.8 26 29 22.5 29C20 29 19 27 19 24.5V16"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13 21.5C14.2 21.5 15 22.5 15 24"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M23 21.5C21.8 21.5 21 22.5 21 24"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const GroundingIcon: React.FC<{className?: string}> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M14 14L8 8M8 8H13M8 8V13"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 14L28 8M28 8H23M28 8V13"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M14 22L8 28M8 28H13M8 28V23"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M22 22L28 28M28 28H23M28 28V23"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="18" cy="18" r="2.2" fill="currentColor" />
  </svg>
);

export const DelayTimerIcon: React.FC<{className?: string}> = ({
  className = 'w-8 h-8',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M15 6H21M18 6V9"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <circle cx="18" cy="20" r="10.5" stroke="currentColor" strokeWidth="2" />
    <path
      d="M15.8 16.5V23.5M20.2 16.5V23.5"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);
