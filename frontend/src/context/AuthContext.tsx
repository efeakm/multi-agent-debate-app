import { createContext, useContext, useState } from 'react';
import type { ReactNode } from 'react';

interface AuthContextValue {
    token: string | null;
    email: string | null;
    login: (token: string, email: string) => void;
    logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [token, setToken] = useState<string | null>(() => {
        return sessionStorage.getItem('authToken');
    });
    const [email, setEmail] = useState<string | null>(() => {
        return sessionStorage.getItem('authEmail');
    });

    const login = (newToken: string, newEmail: string) => {
        setToken(newToken);
        setEmail(newEmail);
        sessionStorage.setItem('authToken', newToken);
        sessionStorage.setItem('authEmail', newEmail);
    };

    const logout = () => {
        setToken(null);
        setEmail(null);
        sessionStorage.removeItem('authToken');
        sessionStorage.removeItem('authEmail');
    };

    return (
        <AuthContext.Provider value={{ token, email, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
