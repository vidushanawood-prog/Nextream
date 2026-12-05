import React, { useState } from 'react';
import { Plus, Pencil, Trash2, Check, Baby, Sparkles, Shield } from 'lucide-react';

export interface ViewerProfile {
  id: string;
  name: string;
  avatarColor: string;
  avatarEmoji: string;
  isKids: boolean;
}

export const AVATAR_PRESETS: { color: string; emoji: string; label: string }[] = [
  { color: 'from-[#E50914] to-[#8a050c]', emoji: '🎬', label: 'Crimson Director' },
  { color: 'from-[#1d4ed8] to-[#1e3a8a]', emoji: '🍿', label: 'Midnight Popcorn' },
  { color: 'from-[#047857] to-[#064e3b]', emoji: '🚀', label: 'Cosmic Explorer' },
  { color: 'from-[#d97706] to-[#78350f]', emoji: '🦁', label: 'Golden Classic' },
];

export function getDefaultProfiles(defaultName: string): ViewerProfile[] {
  return [
    {
      id: 'profile-main',
      name: defaultName || 'Cinema Lover',
      avatarColor: AVATAR_PRESETS[0].color,
      avatarEmoji: AVATAR_PRESETS[0].emoji,
      isKids: false,
    },
    {
      id: 'profile-classics',
      name: 'Noir & Classics',
      avatarColor: AVATAR_PRESETS[1].color,
      avatarEmoji: AVATAR_PRESETS[1].emoji,
      isKids: false,
    },
    {
      id: 'profile-kids',
      name: 'Family & Kids',
      avatarColor: AVATAR_PRESETS[2].color,
      avatarEmoji: AVATAR_PRESETS[2].emoji,
      isKids: true,
    },
  ];
}

interface ProfileGateProps {
  profiles: ViewerProfile[];
  onSelectProfile: (profile: ViewerProfile) => void;
  onUpdateProfiles: (updated: ViewerProfile[]) => void;
}

export const ProfileGate: React.FC<ProfileGateProps> = ({
  profiles,
  onSelectProfile,
  onUpdateProfiles,
}) => {
  const [isManaging, setIsManaging] = useState(false);
  const [editingProfile, setEditingProfile] = useState<ViewerProfile | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const [formName, setFormName] = useState('');
  const [formKids, setFormKids] = useState(false);
  const [formPresetIdx, setFormPresetIdx] = useState(0);

  const openCreateModal = () => {
    if (profiles.length >= 4) return;
    const nextIdx = profiles.length % AVATAR_PRESETS.length;
    setFormName('');
    setFormKids(false);
    setFormPresetIdx(nextIdx);
    setEditingProfile(null);
    setIsCreating(true);
  };

  const openEditModal = (profile: ViewerProfile) => {
    const presetIdx = Math.max(
      0,
      AVATAR_PRESETS.findIndex((p) => p.color === profile.avatarColor)
    );
    setFormName(profile.name);
    setFormKids(profile.isKids);
    setFormPresetIdx(presetIdx);
    setEditingProfile(profile);
    setIsCreating(false);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim() || 'Viewer';
    const preset = AVATAR_PRESETS[formPresetIdx] || AVATAR_PRESETS[0];

    if (isCreating) {
      const newProfile: ViewerProfile = {
        id: `profile-${Date.now()}`,
        name: cleanName.slice(0, 24),
        avatarColor: preset.color,
        avatarEmoji: preset.emoji,
        isKids: formKids,
      };
      onUpdateProfiles([...profiles, newProfile]);
    } else if (editingProfile) {
      const updated = profiles.map((p) =>
        p.id === editingProfile.id
          ? {
              ...p,
              name: cleanName.slice(0, 24),
              avatarColor: preset.color,
              avatarEmoji: preset.emoji,
              isKids: formKids,
            }
          : p
      );
      onUpdateProfiles(updated);
    }

    setIsCreating(false);
    setEditingProfile(null);
  };

  const handleDeleteProfile = (id: string) => {
    if (profiles.length <= 1) return;
    onUpdateProfiles(profiles.filter((p) => p.id !== id));
    setEditingProfile(null);
  };

  return (
    <div className="min-h-screen bg-[#141414] text-white flex flex-col items-center justify-center px-6 py-12">
      <div className="mb-10 text-center">
        <span className="font-display text-3xl tracking-wider text-[#E50914] block mb-4">
          NETSTREAM
        </span>
        <h1 className="font-display text-4xl sm:text-5xl md:text-6xl tracking-wide text-white">
          {isManaging ? 'Manage Profiles' : "Who's Watching?"}
        </h1>
        <p className="mt-2 text-sm text-neutral-400">
          {isManaging
            ? 'Customize profile names, avatar styles, or Kids-friendly catalog filters (up to 4 profiles).'
            : 'Select a profile to load your personalized Continue Watching history and My List.'}
        </p>
      </div>

      {/* Profiles Row */}
      <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-8 max-w-4xl">
        {profiles.map((profile) => (
          <div key={profile.id} className="group flex flex-col items-center">
            <button
              type="button"
              onClick={() => {
                if (isManaging) {
                  openEditModal(profile);
                } else {
                  onSelectProfile(profile);
                }
              }}
              className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-md bg-gradient-to-br overflow-hidden border-2 border-transparent group-hover:border-white transition-all duration-200 group-hover:scale-105 flex flex-col items-center justify-center shadow-xl cursor-pointer"
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${profile.avatarColor} opacity-95`}
              />

              {/* Netflix-style Avatar Smile / Icon */}
              <span className="relative z-10 text-4xl sm:text-5xl select-none">
                {profile.avatarEmoji}
              </span>

              {profile.isKids && (
                <span className="relative z-10 mt-2 text-[11px] font-bold tracking-wider uppercase text-white/95">
                  KIDS
                </span>
              )}

              {isManaging && (
                <div className="absolute inset-0 z-20 bg-black/60 flex items-center justify-center">
                  <div className="w-10 h-10 rounded-full bg-white/20 border border-white flex items-center justify-center">
                    <Pencil className="w-5 h-5 text-white" />
                  </div>
                </div>
              )}
            </button>

            <span className="mt-3 text-sm sm:text-base font-medium text-neutral-400 group-hover:text-white transition-colors">
              {profile.name}
            </span>
            <span className="text-xs text-neutral-500 mt-0.5">
              {profile.isKids ? 'Kids-Friendly Catalog' : 'All Feature Films'}
            </span>
          </div>
        ))}

        {/* Add Profile Button (up to 4 profiles) */}
        {profiles.length < 4 && (
          <div className="group flex flex-col items-center">
            <button
              type="button"
              onClick={openCreateModal}
              className="w-28 h-28 sm:w-36 sm:h-36 rounded-md bg-[#1c1c1c] hover:bg-[#252525] border-2 border-neutral-700 hover:border-white transition-all duration-200 hover:scale-105 flex flex-col items-center justify-center cursor-pointer"
            >
              <div className="w-12 h-12 rounded-full bg-neutral-800 group-hover:bg-[#E50914] flex items-center justify-center transition-colors">
                <Plus className="w-6 h-6 text-neutral-300 group-hover:text-white" />
              </div>
            </button>
            <span className="mt-3 text-sm sm:text-base font-medium text-neutral-400 group-hover:text-white transition-colors">
              Add Profile
            </span>
            <span className="text-xs text-neutral-500 mt-0.5">
              {4 - profiles.length} slot{4 - profiles.length === 1 ? '' : 's'} left
            </span>
          </div>
        )}
      </div>

      {/* Manage Profiles Toggle Button */}
      <div className="mt-12">
        <button
          type="button"
          onClick={() => setIsManaging((prev) => !prev)}
          className={`px-7 py-2.5 rounded text-sm font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            isManaging
              ? 'bg-[#E50914] hover:bg-[#f6121d] text-white'
              : 'bg-transparent hover:bg-neutral-900 border border-neutral-600 hover:border-white text-neutral-300 hover:text-white'
          }`}
        >
          {isManaging ? 'Done Managing' : 'Manage Profiles'}
        </button>
      </div>

      {/* Create / Edit Profile Modal */}
      {(isCreating || editingProfile) && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#181818] border border-neutral-800 rounded-md p-6 shadow-2xl">
            <h2 className="font-display text-3xl tracking-wide text-white mb-1">
              {isCreating ? 'Add Profile' : 'Edit Profile'}
            </h2>
            <p className="text-xs text-neutral-400 mb-5">
              Personalize this viewer profile for separate watchlists and Continue Watching history.
            </p>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Profile Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. Alex, Classic Cinema, Kids"
                  className="w-full px-3.5 py-2.5 rounded bg-[#222222] border border-neutral-700 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E50914]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-2">
                  Choose Avatar Theme
                </label>
                <div className="grid grid-cols-4 gap-2.5">
                  {AVATAR_PRESETS.map((preset, idx) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setFormPresetIdx(idx)}
                      className={`h-16 rounded bg-gradient-to-br ${preset.color} flex items-center justify-center text-2xl border-2 transition-transform cursor-pointer ${
                        formPresetIdx === idx
                          ? 'border-white scale-105'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      {preset.emoji}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded bg-[#202020] border border-neutral-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Baby className="w-5 h-5 text-[#E50914] shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-white">Kids-Friendly Profile?</p>
                    <p className="text-[11px] text-neutral-400">
                      Filters out intense horror and adult noir thrillers.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormKids((prev) => !prev)}
                  className={`w-11 h-6 rounded-full transition-colors p-0.5 cursor-pointer ${
                    formKids ? 'bg-[#E50914]' : 'bg-neutral-700'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white transition-transform ${
                      formKids ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-3 flex items-center justify-between gap-3">
                {editingProfile && profiles.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteProfile(editingProfile.id)}
                    className="px-3.5 py-2 rounded bg-neutral-900 hover:bg-red-950/60 border border-neutral-700 text-xs text-red-400 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreating(false);
                      setEditingProfile(null);
                    }}
                    className="px-4 py-2 rounded bg-neutral-800 hover:bg-neutral-700 text-xs font-medium text-neutral-200 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded bg-[#E50914] hover:bg-[#f6121d] text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Profile</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
