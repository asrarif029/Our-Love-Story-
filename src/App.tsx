import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  auth,
  getAdminSessionToken,
  getVisitorSessionToken,
  logOutAll,
} from './lib/firebase.ts';
import {
  EMPTY_SETTINGS,
  fetchFirestoreEntranceInfo,
  fetchFirestoreStoryPayload,
  formatFriendlyFirestoreError,
  syncFirestoreMember,
} from './lib/firestore-story.ts';
import type { AuthUser, EntranceInfo, StoryPayload } from './types/story.ts';
import { useLanguage } from './i18n/LanguageContext.tsx';
import { pickText } from './i18n/translations.ts';
import { AmbientPetals } from './components/AmbientPetals.tsx';
import { PrivateEntrance } from './components/PrivateEntrance.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { LoveCounterSection } from './components/LoveCounterSection.tsx';
import { MemoriesGallerySection } from './components/MemoriesGallerySection.tsx';
import { TimelineSection } from './components/TimelineSection.tsx';
import { LoveLettersSection } from './components/LoveLettersSection.tsx';
import { MusicPlayerSection } from './components/MusicPlayerSection.tsx';
import { SurpriseSection } from './components/SurpriseSection.tsx';
import { FutureSection } from './components/FutureSection.tsx';
import { FinalMessageSection } from './components/FinalMessageSection.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AdminLoginModal } from './components/AdminLoginModal.tsx';

const EMPTY_STORY_PAYLOAD: StoryPayload = {
  settings: EMPTY_SETTINGS,
  categories: [],
  memories: [],
  timeline: [],
  letters: [],
  songs: [],
  futureItems: [],
};

export default function App() {
  const { lang } = useLanguage();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [entrance, setEntrance] = useState<EntranceInfo | null>(null);
  const [loadingEntrance, setLoadingEntrance] = useState(true);

  const [story, setStory] = useState<StoryPayload | null>(null);
  const [loadingStory, setLoadingStory] = useState(false);
  const [storyError, setStoryError] = useState('');
  const [activeView, setActiveView] = useState<'story' | 'admin'>('story');

  const [adminUnlocked, setAdminUnlocked] = useState<boolean>(() => Boolean(getAdminSessionToken()));
  const [adminModalOpen, setAdminModalOpen] = useState(false);

  const fetchEntrance = useCallback(async () => {
    setLoadingEntrance(true);
    try {
      const firestoreEntrance = await fetchFirestoreEntranceInfo();
      if (firestoreEntrance) {
        setEntrance(firestoreEntrance);
      }
    } catch {
      // ignore transient entrance fetch errors before login
    } finally {
      setLoadingEntrance(false);
    }
  }, []);

  const fetchStory = useCallback(async () => {
    setLoadingStory(true);
    setStoryError('');
    try {
      const firestoreStory = await fetchFirestoreStoryPayload();
      setStory(firestoreStory);
    } catch (err) {
      const friendly = formatFriendlyFirestoreError(err, 'Unable to load story.');
      setStoryError(friendly);
      setStory((prev) => prev ?? EMPTY_STORY_PAYLOAD);
    } finally {
      setLoadingStory(false);
    }
  }, []);

  useEffect(() => {
    void fetchEntrance();
  }, [fetchEntrance]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const baseUser: AuthUser = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'Member',
          role: 'visitor',
          authType: 'firebase',
        };
        setUser(baseUser);
        setAuthReady(true);

        void syncFirestoreMember(baseUser).then((syncedUser) => {
          setUser((prev) => (prev?.uid === syncedUser.uid ? syncedUser : prev));
        });
        return;
      }

      if (!getVisitorSessionToken() && !getAdminSessionToken()) {
        setUser(null);
        setStory(null);
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      void fetchStory();
    }
  }, [user, fetchStory]);

  async function handleLogout() {
    await logOutAll();
    setUser(null);
    setStory(null);
    setAdminUnlocked(false);
    setAdminModalOpen(false);
    setActiveView('story');
    void fetchEntrance();
  }

  function handleSecretAdminTrigger() {
    setAdminUnlocked(true);
    setActiveView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#24151D] text-[#F4E9E9] flex items-center justify-center">
        <p className="font-serif italic text-xl text-[#E7A6B9]">
          {lang === 'bn' ? 'আমাদের ভালোবাসার গল্প খুলছে...' : 'Opening Our Love Story...'}
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <AmbientPetals />
        <PrivateEntrance
          entrance={entrance}
          loadingEntrance={loadingEntrance}
          onAuthenticated={(authedUser) => {
            setUser(authedUser);
            setActiveView('story');
          }}
        />
      </>
    );
  }

  const localizedSiteTitle = story
    ? pickText(story.settings.siteTitle, story.settings.siteTitleBn, lang)
    : entrance
      ? pickText(entrance.siteTitle, entrance.siteTitleBn, lang)
      : lang === 'bn'
        ? 'আমাদের ভালোবাসার গল্প'
        : 'Our Love Story';

  return (
    <div className="min-h-screen bg-[#24151D] text-[#F4E9E9] relative">
      <AmbientPetals />

      <div className="relative z-10">
        <Navbar
          siteTitle={localizedSiteTitle}
          activeView={activeView}
          isAdmin={user?.role === 'admin' || adminUnlocked}
          onOpenAdmin={() => {
            if (user?.role === 'admin' || adminUnlocked) {
              setAdminUnlocked(true);
              setActiveView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            } else {
              setAdminModalOpen(true);
            }
          }}
          onReturnToStory={() => {
            setActiveView('story');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onLogout={handleLogout}
        />

        {loadingStory && !story ? (
          <div className="min-h-[70vh] flex items-center justify-center px-4">
            <div className="text-center">
              <p className="font-serif text-3xl text-[#F4E9E9]">
                {lang === 'bn' ? 'তোমাদের স্মৃতিগুলো সাজানো হচ্ছে...' : 'Gathering Your Memories...'}
              </p>
              <p className="mt-2 text-sm text-[#E7A6B9]">
                {lang === 'bn'
                  ? 'ছবি, ভালোবাসার চিঠি আর মাইলফলকগুলো লোড হচ্ছে।'
                  : 'Loading photographs, love letters, and milestones.'}
              </p>
            </div>
          </div>
        ) : storyError && !story ? (
          <div className="min-h-[70vh] flex items-center justify-center px-4">
            <div className="glass-wine rounded-2xl p-8 max-w-md text-center">
              <p className="font-serif text-2xl text-[#F4E9E9]">
                {lang === 'bn' ? 'গল্পটি লোড করা যায়নি' : 'Could Not Load Story'}
              </p>
              <p className="mt-2 text-sm text-[#E7A6B9]">{storyError}</p>
              <button
                type="button"
                onClick={() => void fetchStory()}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#D4AF70] text-[#24151D] text-sm font-semibold"
              >
                {lang === 'bn' ? 'আবার চেষ্টা করো' : 'Try Again'}
              </button>
            </div>
          </div>
        ) : story ? (
          activeView === 'admin' && adminUnlocked ? (
            <AdminDashboard
              story={story}
              currentUser={user}
              onRefresh={async () => {
                await Promise.all([fetchStory(), fetchEntrance()]);
              }}
              onBackToStory={() => {
                setActiveView('story');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          ) : (
            <main>
              <HeroSection settings={story.settings} />
              <LoveCounterSection settings={story.settings} />
              <MemoriesGallerySection
                categories={story.categories}
                memories={story.memories}
              />
              <TimelineSection events={story.timeline} />
              <LoveLettersSection letters={story.letters} />
              <MusicPlayerSection songs={story.songs} />
              <SurpriseSection settings={story.settings} />
              <FutureSection items={story.futureItems} />
              <FinalMessageSection
                settings={story.settings}
                onSecretAdminTrigger={handleSecretAdminTrigger}
                onLogout={handleLogout}
              />
            </main>
          )
        ) : null}
      </div>

      <AdminLoginModal
        open={adminModalOpen}
        hasAdminPassword={story?.settings.hasAdminPassword ?? entrance?.hasAdminPassword ?? false}
        hasEnvAdminPassword={
          story?.settings.hasEnvAdminPassword ?? entrance?.hasEnvAdminPassword ?? false
        }
        onClose={() => setAdminModalOpen(false)}
        onSuccess={() => {
          setAdminUnlocked(true);
          setAdminModalOpen(false);
          setActiveView('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          void fetchEntrance();
        }}
      />
    </div>
  );
}
