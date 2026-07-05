'use client';

import { useState, useEffect, useRef } from 'react';
import api from '@/lib/api';

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  displayName: string;
}

interface UserAutocompleteProps {
  value?: string;
  onChange: (userId: string | undefined) => void;
  placeholder?: string;
}

export default function UserAutocomplete({ value, onChange, placeholder = 'Filter by user...' }: UserAutocompleteProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadUsers();
  }, []);

  useEffect(() => {
    if (value) {
      const selectedUser = users.find((u) => u.id === value);
      if (selectedUser) {
        setInputValue(selectedUser.displayName);
      } else {
        setInputValue('');
      }
    } else {
      setInputValue('');
    }
  }, [value, users]);

  useEffect(() => {
    if (inputValue.trim() === '') {
      setFilteredUsers(users);
    } else {
      const searchTerm = inputValue.toLowerCase();
      setFilteredUsers(
        users.filter(
          (user) =>
            user.email.toLowerCase().includes(searchTerm) ||
            user.firstName?.toLowerCase().includes(searchTerm) ||
            user.lastName?.toLowerCase().includes(searchTerm) ||
            user.displayName.toLowerCase().includes(searchTerm),
        ),
      );
    }
  }, [inputValue, users]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users');
      setUsers(res.data);
      setFilteredUsers(res.data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setInputValue(newValue);
    setIsOpen(true);

    // If input is cleared, clear the selection
    if (newValue.trim() === '') {
      onChange(undefined);
    }
  };

  const handleSelectUser = (user: User) => {
    setInputValue(user.displayName);
    onChange(user.id);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setInputValue('');
    onChange(undefined);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleFocus = () => {
    setIsOpen(true);
  };

  return (
    <div ref={wrapperRef} className="relative min-w-[250px]">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={handleInputChange}
          onFocus={handleFocus}
          placeholder={placeholder}
          className="w-full py-2.5 px-3 pr-10 border border-black/20 rounded text-sm transition-all duration-200 bg-white text-black focus:outline-none focus:border-blue-600 focus:border-2"
        />
        {value && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Clear selection"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path
                fillRule="evenodd"
                d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                clipRule="evenodd"
              />
            </svg>
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-black/20 rounded shadow-lg max-h-60 overflow-auto">
          {loading ? (
            <div className="py-3 px-4 text-sm text-gray-500">Loading users...</div>
          ) : filteredUsers.length === 0 ? (
            <div className="py-3 px-4 text-sm text-gray-500">No users found</div>
          ) : (
            filteredUsers.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => handleSelectUser(user)}
                className={`w-full text-left py-2.5 px-4 text-sm transition-colors hover:bg-blue-50 ${
                  value === user.id ? 'bg-blue-100 font-medium' : 'text-black'
                }`}
              >
                <div className="font-medium">{user.displayName}</div>
                {user.firstName || user.lastName ? (
                  <div className="text-xs text-gray-500 mt-0.5">{user.email}</div>
                ) : null}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

