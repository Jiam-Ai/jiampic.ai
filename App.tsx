/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useState, ChangeEvent, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { generateDecadeImage } from './services/geminiService';
import PolaroidCard from './components/PolaroidCard';
import { createAlbumPage } from './lib/albumUtils';
import Footer from './components/Footer';
import CameraCapture from './components/CameraCapture';
import AuthPage from './components/AuthPage';
import { auth } from './firebase';
// FIX: The User, onAuthStateChanged, and signOut members are not exported from 'firebase/auth'.
// Using the compat library and v8 namespaced syntax instead.
import firebase from 'firebase/compat/app';


const DECADES = ['1950s', '1960s', '1970s', '1980s', '1990s', '2000s'];

const DECADE_DESCRIPTIONS: Record<string, string> = {
    '1950s': "The era of rock 'n' roll, greaser jackets, and poodle skirts. Think classic Hollywood glamour and the birth of teenage rebellion.",
    '1960s': "A revolution in fashion, from polished Mod looks to the free-spirited hippie movement with bell-bottoms and psychedelic prints.",
    '1970s': "Defined by disco fever and bohemian flair. Earth tones, flare jeans, platform shoes, and feathered hair were all the rage.",
    '1980s': "Bigger was better! Big hair, bold colors, shoulder pads, and neon everything. The decade of pop icons and power dressing.",
    '1990s': "From grunge rock's flannel and ripped jeans to hip-hop's baggy sportswear. A decade of casual, minimalist, and alternative styles.",
    '2000s': "The new millennium brought low-rise jeans, velour tracksuits, and a heavy dose of denim, all with a touch of Y2K tech optimism.",
};


// Pre-defined positions for a scattered look on desktop
const POSITIONS = [
    { top: '5%', left: '10%', rotate: -8 },
    { top: '15%', left: '60%', rotate: 5 },
    { top: '45%', left: '5%', rotate: 3 },
    { top: '2%', left: '35%', rotate: 10 },
    { top: '40%', left: '70%', rotate: -12 },
    { top: '50%', left: '38%', rotate: -3 },
];

const GHOST_POLAROIDS_CONFIG = [
  { initial: { x: "-150%", y: "-100%", rotate: -30 }, transition: { delay: 0.2 } },
  { initial: { x: "150%", y: "-80%", rotate: 25 }, transition: { delay: 0.4 } },
  { initial: { x: "-120%", y: "120%", rotate: 45 }, transition: { delay: 0.6 } },
  { initial: { x: "180%", y: "90%", rotate: -20 }, transition: { delay: 0.8 } },
  { initial: { x: "0%", y: "-200%", rotate: 0 }, transition: { delay: 0.5 } },
  { initial: { x: "100%", y: "150%", rotate: 10 }, transition: { delay: 0.3 } },
];


type ImageStatus = 'pending' | 'done' | 'error';
interface GeneratedImage {
    status: ImageStatus;
    url?: string;
    error?: string;
}

const primaryButtonClasses = "font-permanent-marker text-xl text-center text-black bg-yellow-400 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:-rotate-2 hover:bg-yellow-300 shadow-[2px_2px_0px_2px_rgba(0,0,0,0.2)] disabled:opacity-50";
const secondaryButtonClasses = "font-permanent-marker text-xl text-center text-white bg-white/10 backdrop-blur-sm border-2 border-white/80 py-3 px-8 rounded-sm transform transition-transform duration-200 hover:scale-105 hover:rotate-2 hover:bg-white hover:text-black disabled:opacity-50";

// --- Verification Page Component ---
const VerificationPage: React.FC = () => {
    const [message, setMessage] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isResending, setIsResending] = useState(false);
    const [isChecking, setIsChecking] = useState(false);

    const user = auth.currentUser;

    const handleResend = async () => {
        setIsResending(true);
        setMessage(null);
        setError(null);
        if (user) {
            try {
                await user.sendEmailVerification();
                setMessage("A new verification email has been sent.");
            } catch (err) {
                setError("Failed to send verification email. Please try again later.");
                console.error(err);
            } finally {
                setIsResending(false);
            }
        }
    };

    const handleLogout = async () => {
        await auth.signOut();
    };
    
    const handleManualCheck = async () => {
        setIsChecking(true);
        setError(null);
        setMessage(null);
        if (user) {
            await user.reload();
            // The listener in App.tsx will pick up the change if verified.
            // If not, we show an error message.
            if (!auth.currentUser?.emailVerified) {
                 setTimeout(() => { // give listener a moment to react
                    setError("Your email is still not verified. Please check your inbox (and spam folder).");
                    setIsChecking(false);
                }, 1000);
            }
        } else {
             setIsChecking(false);
        }
    };

    return (
        <motion.div
            key="verification-page"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.5 }}
            className="z-10 flex flex-col items-center justify-center w-full h-full flex-1 min-h-0 text-center"
        >
             <div className="w-full max-w-md p-8 bg-black/20 backdrop-blur-sm rounded-lg border border-white/10 shadow-xl">
                <h1 className="font-permanent-marker text-3xl text-yellow-400 mb-4">Verify Your Email</h1>
                <p className="text-neutral-300 mb-6">
                    A verification link has been sent to <span className="font-bold text-white">{user?.email}</span>. Please check your inbox and click the link to activate your account.
                </p>
                
                {message && <p className="text-green-400 text-sm mb-4">{message}</p>}
                {error && <p className="text-red-400 text-sm mb-4">{error}</p>}

                <div className="flex flex-col items-center gap-4 mt-6">
                    <button onClick={handleManualCheck} className={primaryButtonClasses} disabled={isChecking}>
                       {isChecking ? "Checking..." : "I've Verified, Continue"}
                    </button>
                    <button onClick={handleResend} className={secondaryButtonClasses} disabled={isResending}>
                        {isResending ? 'Sending...' : 'Resend Email'}
                    </button>
                    <button onClick={handleLogout} className="text-neutral-500 hover:text-white mt-4 text-sm font-sans underline">
                        Log out
                    </button>
                </div>
            </div>
        </motion.div>
    );
};
// --- End Verification Page Component ---


const useMediaQuery = (query: string) => {
    const [matches, setMatches] = useState(false);
    useEffect(() => {
        const media = window.matchMedia(query);
        if (media.matches !== matches) {
            setMatches(media.matches);
        }
        const listener = () => setMatches(media.matches);
        window.addEventListener('resize', listener);
        return () => window.removeEventListener('resize', listener);
    }, [matches, query]);
    return matches;
};

function App() {
    const [authStatus, setAuthStatus] = useState<'loading' | 'authenticated' | 'unauthenticated' | 'needs-verification'>('loading');
    const [uploadedImage, setUploadedImage] = useState<string | null>(null);
    const [generatedImages, setGeneratedImages] = useState<Record<string, GeneratedImage>>({});
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isDownloading, setIsDownloading] = useState<boolean>(false);
    const [appState, setAppState] = useState<'idle' | 'image-uploaded' | 'generating' | 'results-shown'>('idle');
    const [isCameraOpen, setIsCameraOpen] = useState<boolean>(false);
    const dragAreaRef = useRef<HTMLDivElement>(null);
    const isMobile = useMediaQuery('(max-width: 768px)');

    useEffect(() => {
        // FIX: Replaced onAuthStateChanged(auth, ...) with auth.onAuthStateChanged(...) and User type with firebase.User
        const unsubscribe = auth.onAuthStateChanged(async (user: firebase.User | null) => {
            if (user) {
                await user.reload(); // Get the latest user data (including emailVerified)
                if (user.emailVerified) {
                    setAuthStatus('authenticated');
                } else {
                    setAuthStatus('needs-verification');
                }
            } else {
                setAuthStatus('unauthenticated');
            }
        });
        return () => unsubscribe(); // Cleanup subscription on component unmount
    }, []);


    const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                setUploadedImage(reader.result as string);
                setAppState('image-uploaded');
                setGeneratedImages({}); // Clear previous results
            };
            reader.readAsDataURL(file);
        }
    };

    const handleImageCapture = (imageDataUrl: string) => {
        setUploadedImage(imageDataUrl);
        setAppState('image-uploaded');
        setGeneratedImages({}); // Clear previous results
        setIsCameraOpen(false);
    };

    const handleGenerateClick = async () => {
        if (!uploadedImage) return;

        setIsLoading(true);
        setAppState('generating');
        
        const initialImages: Record<string, GeneratedImage> = {};
        DECADES.forEach(decade => {
            initialImages[decade] = { status: 'pending' };
        });
        setGeneratedImages(initialImages);

        const concurrencyLimit = 2; // Process two decades at a time
        const decadesQueue = [...DECADES];

        const processDecade = async (decade: string) => {
            try {
                const prompt = `Reimagine the person in this photo in the style of the ${decade}. This includes clothing, hairstyle, photo quality, and the overall aesthetic of that decade. The output must be a photorealistic image showing the person clearly.`;
                const resultUrl = await generateDecadeImage(uploadedImage, prompt);
                setGeneratedImages(prev => ({
                    ...prev,
                    [decade]: { status: 'done', url: resultUrl },
                }));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
                setGeneratedImages(prev => ({
                    ...prev,
                    [decade]: { status: 'error', error: errorMessage },
                }));
                console.error(`Failed to generate image for ${decade}:`, err);
            }
        };

        const workers = Array(concurrencyLimit).fill(null).map(async () => {
            while (decadesQueue.length > 0) {
                const decade = decadesQueue.shift();
                if (decade) {
                    await processDecade(decade);
                }
            }
        });

        await Promise.all(workers);

        setIsLoading(false);
        setAppState('results-shown');
    };

    const handleRegenerateDecade = async (decade: string) => {
        if (!uploadedImage) return;

        // Prevent re-triggering if a generation is already in progress
        if (generatedImages[decade]?.status === 'pending') {
            return;
        }
        
        console.log(`Regenerating image for ${decade}...`);

        // Set the specific decade to 'pending' to show the loading spinner
        setGeneratedImages(prev => ({
            ...prev,
            [decade]: { status: 'pending' },
        }));

        // Call the generation service for the specific decade
        try {
            const prompt = `Reimagine the person in this photo in the style of the ${decade}. This includes clothing, hairstyle, photo quality, and the overall aesthetic of that decade. The output must be a photorealistic image showing the person clearly.`;
            const resultUrl = await generateDecadeImage(uploadedImage, prompt);
            setGeneratedImages(prev => ({
                ...prev,
                [decade]: { status: 'done', url: resultUrl },
            }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setGeneratedImages(prev => ({
                ...prev,
                [decade]: { status: 'error', error: errorMessage },
            }));
            console.error(`Failed to regenerate image for ${decade}:`, err);
        }
    };
    
    const handleReset = async () => {
        setUploadedImage(null);
        setGeneratedImages({});
        setAppState('idle');
        try {
            // FIX: Replaced signOut(auth) with auth.signOut()
            await auth.signOut();
        } catch (error) {
            console.error("Error signing out:", error);
        }
    };

    const handleDownloadIndividualImage = (decade: string) => {
        const image = generatedImages[decade];
        if (image?.status === 'done' && image.url) {
            const link = document.createElement('a');
            link.href = image.url;
            link.download = `past-forward-${decade}.jpg`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
    };

    const handleDownloadAlbum = async () => {
        setIsDownloading(true);
        try {
            const imageData = Object.entries(generatedImages)
                .filter(([, image]) => image.status === 'done' && image.url)
                .reduce((acc, [decade, image]) => {
                    acc[decade] = image!.url!;
                    return acc;
                }, {} as Record<string, string>);

            if (Object.keys(imageData).length < DECADES.length) {
                alert("Please wait for all images to finish generating before downloading the album.");
                return;
            }

            const albumDataUrl = await createAlbumPage(imageData);

            const link = document.createElement('a');
            link.href = albumDataUrl;
            link.download = 'past-forward-album.jpg';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

        } catch (error) {
            console.error("Failed to create or download album:", error);
            alert("Sorry, there was an error creating your album. Please try again.");
        } finally {
            setIsDownloading(false);
        }
    };
    
    return (
        <main className="bg-black text-neutral-200 min-h-screen w-full flex flex-col items-center justify-center p-4 pb-24 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-full bg-grid-white/[0.05]"></div>
            
            <AnimatePresence mode="wait">
                {authStatus === 'loading' && (
                    <motion.div key="loader" className="z-10 flex items-center justify-center flex-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <svg className="animate-spin h-12 w-12 text-yellow-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                    </motion.div>
                )}
                {authStatus === 'unauthenticated' && (
                    <AuthPage key="auth" />
                )}
                {authStatus === 'needs-verification' && (
                    <VerificationPage key="verification" />
                )}
                {authStatus === 'authenticated' && (
                    <motion.div
                        key="app"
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

                        {appState === 'idle' && (
                            <div className="relative flex flex-col items-center justify-center w-full">
                                {/* Ghost polaroids for intro animation */}
                                {GHOST_POLAROIDS_CONFIG.map((config, index) => (
                                    <motion.div
                                        key={index}
                                        className="absolute w-80 h-[26rem] rounded-md p-4 bg-neutral-100/10 blur-sm"
                                        initial={config.initial}
                                        animate={{
                                            x: "0%", y: "0%", rotate: (Math.random() - 0.5) * 20,
                                            scale: 0,
                                            opacity: 0,
                                        }}
                                        transition={{
                                            ...config.transition,
                                            ease: "circOut",
                                            duration: 2,
                                        }}
                                    />
                                ))}
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.8 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ delay: 2, duration: 0.8, type: 'spring' }}
                                    className="flex flex-col items-center"
                                >
                                    <label htmlFor="file-upload" className="cursor-pointer group transform hover:scale-105 transition-transform duration-300">
                                        <PolaroidCard 
                                            caption="Click to begin"
                                            status="done"
                                        />
                                    </label>
                                    <input id="file-upload" type="file" className="hidden" accept="image/png, image/jpeg, image/webp" onChange={handleImageUpload} />
                                    <p className="mt-8 font-permanent-marker text-neutral-500 text-center max-w-xs text-lg">
                                        Click the polaroid to upload your photo and start your journey through time.
                                    </p>
                                    <button
                                        onClick={() => setIsCameraOpen(true)}
                                        className={`${secondaryButtonClasses} mt-6`}
                                    >
                                        Or use your camera
                                    </button>
                                </motion.div>
                            </div>
                        )}

                        {appState === 'image-uploaded' && uploadedImage && (
                            <div className="flex flex-col items-center gap-6">
                                <PolaroidCard 
                                    imageUrl={uploadedImage} 
                                    caption="Your Photo" 
                                    status="done"
                                />
                                <div className="flex items-center gap-4 mt-4">
                                    <button onClick={() => { setUploadedImage(null); setAppState('idle'); }} className={secondaryButtonClasses}>
                                        Different Photo
                                    </button>
                                    <button onClick={handleGenerateClick} className={primaryButtonClasses}>
                                        Generate
                                    </button>
                                </div>
                            </div>
                        )}

                        {(appState === 'generating' || appState === 'results-shown') && (
                            <>
                                {isMobile ? (
                                    <div className="w-full max-w-sm flex-1 overflow-y-auto mt-4 space-y-12 p-4">
                                        {DECADES.map((decade) => (
                                            <PolaroidCard
                                                key={decade}
                                                caption={decade}
                                                description={DECADE_DESCRIPTIONS[decade]}
                                                status={generatedImages[decade]?.status || 'pending'}
                                                imageUrl={generatedImages[decade]?.url}
                                                error={generatedImages[decade]?.error}
                                                onShake={handleRegenerateDecade}
                                                onDownload={handleDownloadIndividualImage}
                                                isMobile={isMobile}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div ref={dragAreaRef} className="relative w-full max-w-5xl h-[600px] mt-4">
                                        {DECADES.map((decade, index) => {
                                            const { top, left, rotate } = POSITIONS[index];
                                            return (
                                                <motion.div
                                                    key={decade}
                                                    className="absolute cursor-grab active:cursor-grabbing"
                                                    style={{ top, left }}
                                                    initial={{ opacity: 0, scale: 0.5, y: 100, rotate: 0 }}
                                                    animate={{ 
                                                        opacity: 1, 
                                                        scale: 1, 
                                                        y: 0,
                                                        rotate: `${rotate}deg`,
                                                    }}
                                                    transition={{ type: 'spring', stiffness: 100, damping: 20, delay: index * 0.15 }}
                                                >
                                                    <PolaroidCard 
                                                        dragConstraintsRef={dragAreaRef}
                                                        caption={decade}
                                                        description={DECADE_DESCRIPTIONS[decade]}
                                                        status={generatedImages[decade]?.status || 'pending'}
                                                        imageUrl={generatedImages[decade]?.url}
                                                        error={generatedImages[decade]?.error}
                                                        onShake={handleRegenerateDecade}
                                                        onDownload={handleDownloadIndividualImage}
                                                        isMobile={isMobile}
                                                    />
                                                </motion.div>
                                            );
                                        })}
                                    </div>
                                )}
                                <div className="h-20 mt-4 flex items-center justify-center">
                                    {appState === 'results-shown' && (
                                        <div className="flex flex-col sm:flex-row items-center gap-4">
                                            <button 
                                                onClick={handleDownloadAlbum} 
                                                disabled={isDownloading} 
                                                className={`${primaryButtonClasses} disabled:cursor-not-allowed`}
                                            >
                                                {isDownloading ? 'Creating Album...' : 'Download Album'}
                                            </button>
                                            <button onClick={handleReset} className={secondaryButtonClasses}>
                                                Start Over
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
            <Footer />
            {authStatus === 'authenticated' && isCameraOpen && (
                <CameraCapture 
                    onCapture={handleImageCapture}
                    onClose={() => setIsCameraOpen(false)}
                />
            )}
        </main>
    );
}

export default App;