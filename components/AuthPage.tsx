/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { auth } from '../firebase';
// FIX: The createUserWithEmailAndPassword and signInWithEmailAndPassword members are not exported from 'firebase/auth'.
// Using the compat library and v8 namespaced syntax instead.


interface AuthPageProps {}

const primaryButtonClasses = "font-permanent-marker text-xl text-center text-black bg-yellow-400 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:-rotate-2 hover:bg-yellow-300 shadow-[2px_2px_0px_2px_rgba(0,0,0,0.2)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:hover:rotate-0";

const AuthForm = ({
    isLogin,
    onSubmit,
    email,
    setEmail,
    password,
    setPassword,
    isLoading,
    error,
    info,
}: {
    isLogin: boolean;
    onSubmit: (e: React.FormEvent) => void;
    email: string;
    setEmail: (value: string) => void;
    password: string;
    setPassword: (value: string) => void;
    isLoading: boolean;
    error: string | null;
    info: string | null;
}) => {
    return (
        <motion.div
            key={isLogin ? 'login' : 'signup'}
            initial={{ opacity: 0, x: isLogin ? -50 : 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: isLogin ? 50 : -50 }}
            transition={{ type: 'tween', duration: 0.4 }}
            className="w-full"
        >
            <form onSubmit={onSubmit} className="flex flex-col gap-8">
                <h2 className="font-permanent-marker text-3xl text-center text-neutral-200 -mb-2">
                    {isLogin ? 'Welcome Back' : 'Create Account'}
                </h2>
                <div className="relative">
                    <input
                        type="email"
                        id="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="block w-full px-0 py-2.5 text-lg text-white bg-transparent border-0 border-b-2 border-neutral-600 appearance-none focus:outline-none focus:ring-0 focus:border-yellow-400 transition-colors duration-300 peer"
                        placeholder=" " // Required for the label animation
                    />
                    <label htmlFor="email" className="absolute text-lg text-neutral-400 duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:left-0 peer-focus:text-yellow-400 peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6">
                        Email Address
                    </label>
                </div>
                <div className="relative">
                    <input
                        type="password"
                        id="password"
                        required
                        minLength={6}
                        autoComplete={isLogin ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="block w-full px-0 py-2.5 text-lg text-white bg-transparent border-0 border-b-2 border-neutral-600 appearance-none focus:outline-none focus:ring-0 focus:border-yellow-400 transition-colors duration-300 peer"
                        placeholder=" "
                    />
                    <label htmlFor="password" className="absolute text-lg text-neutral-400 duration-300 transform -translate-y-6 scale-75 top-3 -z-10 origin-[0] peer-focus:left-0 peer-focus:text-yellow-400 peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6">
                        Password
                    </label>
                </div>
                {info && <p className="text-green-300 text-sm text-center -mt-4">{info}</p>}
                {error && <p className="text-red-400 text-sm text-center -mt-4">{error}</p>}
                <button type="submit" className={`${primaryButtonClasses} mt-4`} disabled={isLoading}>
                    {isLoading ? (isLogin ? 'Logging in...' : 'Signing Up...') : (isLogin ? 'Login' : 'Sign Up')}
                </button>
            </form>
        </motion.div>
    );
};


const AuthPage: React.FC<AuthPageProps> = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [infoMessage, setInfoMessage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    const handleFirebaseError = (err: any): string => {
        console.error("Firebase Auth Error:", err.code, err.message);
        switch (err.code) {
            case 'auth/invalid-email':
                return 'Please enter a valid email address.';
            case 'auth/user-not-found':
            case 'auth/wrong-password':
            case 'auth/invalid-credential':
                return 'Invalid email or password.';
            case 'auth/email-already-in-use':
                return 'An account with this email already exists.';
            case 'auth/weak-password':
                return 'Password should be at least 6 characters.';
            default:
                return 'An unexpected error occurred. Please try again.';
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setInfoMessage(null);
        try {
            if (isLogin) {
                // FIX: Replaced signInWithEmailAndPassword(auth, ...) with auth.signInWithEmailAndPassword(...)
                await auth.signInWithEmailAndPassword(email, password);
            } else {
                // FIX: Replaced createUserWithEmailAndPassword(auth, ...) with auth.createUserWithEmailAndPassword(...)
                const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                if (userCredential.user) {
                    await userCredential.user.sendEmailVerification();
                    await auth.signOut(); // Sign out to force login after verification
                    setIsLogin(true); // Switch to login view
                    setEmail(''); // Clear form for security
                    setPassword('');
                    setInfoMessage("Account created! Check your email for a verification link to log in.");
                }
            }
            // onAuthStateChanged in App.tsx will handle the redirect
        } catch (err) {
            setError(handleFirebaseError(err));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <motion.div
            key="auth-page"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0"
        >
             <div className="text-center mb-10">
                <h1 className="text-6xl md:text-8xl font-caveat font-bold text-neutral-100">Past Forward</h1>
                <p className="font-permanent-marker text-neutral-300 mt-2 text-xl tracking-wide">Generate yourself through the decades.</p>
            </div>
            <div className="w-full max-w-sm p-8 bg-black/20 backdrop-blur-sm rounded-lg border border-white/10 shadow-xl overflow-hidden">
                <AnimatePresence mode="wait">
                    <AuthForm
                        isLogin={isLogin}
                        onSubmit={handleSubmit}
                        email={email}
                        setEmail={setEmail}
                        password={password}
                        setPassword={setPassword}
                        isLoading={isLoading}
                        error={error}
                        info={infoMessage}
                    />
                </AnimatePresence>
            </div>
            <p className="text-center text-neutral-400 mt-6 text-sm">
                {isLogin ? "Don't have an account?" : 'Already have an account?'}
                <button
                    onClick={() => {
                        setIsLogin(!isLogin);
                        setError(null);
                        setInfoMessage(null);
                    }}
                    className="font-bold text-yellow-400 hover:text-yellow-300 ml-2 focus:outline-none bg-transparent border-none p-0 cursor-pointer"
                >
                    {isLogin ? 'Sign Up' : 'Login'}
                </button>
            </p>
        </motion.div>
    );
};

export default AuthPage;