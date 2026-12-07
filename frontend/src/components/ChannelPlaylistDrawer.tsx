import React, { useEffect, useState } from 'react';
import { ChevronDown, Play, X } from 'lucide-react';
import { LiveChannel } from '../types/platform.ts';

export interface PlaylistCategoryOption {
  key: string;
  label: string;
  count: number;
}

interface ChannelPlaylistDrawerProps {
  open: boolean;
  onClose: () => void;
  channels: LiveChannel[];
  activeChannelId: number | null;
  onSelectChannel: (channel: LiveChannel) => void;
  categoryOptions: PlaylistCategoryOption[];
  selectedCategoryKey: string;
  onChangeCategory: (key: string) => void;
  embeddedInPlayer?: boolean;
}

const DRAWER_BATCH_SIZE = 50;

export const ChannelPlaylistDrawer = React.memo(function ChannelPlaylistDrawer({
  open,
  onClose,
  channels,
  activeChannelId,
  onSelectChannel,
  categoryOptions,
  selectedCategoryKey,
  onChangeCategory,
  embeddedInPlayer = false,
}: ChannelPlaylistDrawerProps) {
  const activeIdx = activeChannelId ? channels.findIndex((c) => c.id === activeChannelId) : -1;
  const [renderLimit, setRenderLimit] = useState(DRAWER_BATCH_SIZE);

  useEffect(() => {
    const needed = activeIdx >= 0 ? Math.max(DRAWER_BATCH_SIZE, activeIdx + 15) : DRAWER_BATCH_SIZE;
    setRenderLimit(needed);
  }, [selectedCategoryKey, channels.length, activeIdx, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visibleChannels = channels.slice(0, renderLimit);
  const hasMore = renderLimit < channels.length;

  return (
    <>
      {/* Backdrop on mobile/tablet */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={
          embeddedInPlayer
            ? 'absolute inset-0 z-[80] bg-transparent'
            : 'fixed inset-0 z-[80] bg-black/60 backdrop-blur-[2px] lg:bg-transparent lg:backdrop-blur-none'
        }
      />

      <aside
        aria-label="Channels playlist"
        data-tv-trap="true"
        className={
          embeddedInPlayer
            ? 'absolute inset-y-0 right-0 z-[90] flex w-[255px] max-w-[60%] sm:w-[285px] flex-col border-l border-white/15 bg-black/55 text-white shadow-2xl backdrop-blur-md'
            : 'fixed inset-y-0 right-0 z-[90] flex w-full max-w-[380px] flex-col border-l border-white/10 bg-[#141417]/98 text-white shadow-2xl backdrop-blur-xl'
        }
      >
        <div
          className={`flex items-center justify-between border-b border-white/10 ${
            embeddedInPlayer ? 'px-3 py-1.5' : 'px-4 py-3.5'
          }`}
        >
          <h3
            className={`font-display font-semibold tracking-tight text-white ${
              embeddedInPlayer ? 'text-xs' : 'text-sm'
            }`}
          >
            Channels
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close channels playlist"
            className={`inline-flex items-center justify-center text-slate-300 transition-colors hover:bg-white/10 hover:text-white ${
              embeddedInPlayer ? 'h-6 w-6 rounded-md' : 'h-8 w-8 rounded-lg text-slate-400'
            }`}
          >
            <X className={embeddedInPlayer ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>
        </div>

        {!embeddedInPlayer && (
          <div className="border-b border-white/10 px-4 py-3">
            <div className="relative inline-flex w-full items-center rounded-lg border border-white/15 bg-[#1C1D22] px-3 py-2">
              <span className="mr-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                SORT
              </span>
              <select
                aria-label="Filter playlist category"
                value={selectedCategoryKey}
                onChange={(e) => onChangeCategory(e.target.value)}
                className="w-full appearance-none bg-transparent pr-6 text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {categoryOptions.map((opt) => (
                  <option key={opt.key} value={opt.key} className="bg-[#18181B] text-white">
                    {opt.label} ({opt.count})
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-400" />
            </div>
          </div>
        )}

        <div
          className={`flex-1 overflow-y-auto ${
            embeddedInPlayer ? 'space-y-1.5 px-2.5 py-2' : 'space-y-2 p-3'
          }`}
          onScroll={(e) => {
            if (!hasMore) return;
            const el = e.currentTarget;
            if (el.scrollTop + el.clientHeight >= el.scrollHeight - 280) {
              setRenderLimit((prev) => Math.min(channels.length, prev + DRAWER_BATCH_SIZE));
            }
          }}
        >
          {channels.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              No channels in this category.
            </div>
          ) : (
            <>
              {visibleChannels.map((ch) => {
                const isNowPlaying = ch.id === activeChannelId;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => onSelectChannel(ch)}
                    className={`tv-focusable flex w-full rounded-lg text-left transition-colors ${
                      embeddedInPlayer ? 'items-center gap-2.5 px-2 py-1.5' : 'items-start gap-3 p-2.5'
                    } ${
                      isNowPlaying
                        ? 'border border-red-500/85 bg-white/[0.10]'
                        : embeddedInPlayer
                        ? 'border border-transparent bg-white/[0.04] hover:bg-white/[0.08]'
                        : 'border border-transparent hover:bg-white/[0.05]'
                    }`}
                  >
                    <div
                      className={`relative shrink-0 overflow-hidden rounded bg-white ${
                        embeddedInPlayer ? 'h-[58px] w-[92px]' : 'h-16 w-28'
                      }`}
                    >
                      <img
                        src={ch.logoUrl}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-contain p-1"
                      />
                      {isNowPlaying && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                          <span
                            className={`flex items-center justify-center rounded-full bg-red-600 text-white shadow-md ${
                              embeddedInPlayer ? 'h-6 w-6' : 'h-7 w-7'
                            }`}
                          >
                            <Play
                              className={`ml-0.5 fill-current ${
                                embeddedInPlayer ? 'h-3 w-3' : 'h-3.5 w-3.5'
                              }`}
                            />
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      {isNowPlaying && (
                        <span
                          className={`block font-bold uppercase tracking-wider text-red-500 ${
                            embeddedInPlayer ? 'mb-0.5 text-[9px] leading-none' : 'mb-0.5 text-[10px]'
                          }`}
                        >
                          NOW PLAYING
                        </span>
                      )}
                      <p
                        className={`truncate font-semibold text-white ${
                          embeddedInPlayer ? 'text-xs leading-tight' : 'text-sm'
                        }`}
                      >
                        {ch.name}
                      </p>
                      <p
                        className={`truncate font-mono-num ${
                          embeddedInPlayer
                            ? 'mt-0.5 text-[10px] leading-tight text-slate-300'
                            : 'mt-0.5 text-[11px] text-slate-400'
                        }`}
                      >
                        CH {ch.channelNumber} · {ch.language}
                      </p>
                      <p
                        className={
                          embeddedInPlayer
                            ? 'mt-0.5 line-clamp-1 text-[10px] leading-tight text-slate-300/80'
                            : 'mt-1 line-clamp-2 text-[11px] leading-snug text-slate-400'
                        }
                      >
                        {ch.description ||
                          `${ch.name} brings you live ${ch.language} programs, news, and entertainment anytime.`}
                      </p>
                    </div>
                  </button>
                );
              })}
              {hasMore && (
                <button
                  type="button"
                  onClick={() =>
                    setRenderLimit((prev) => Math.min(channels.length, prev + DRAWER_BATCH_SIZE))
                  }
                  className="w-full rounded-lg border border-white/10 bg-white/5 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  Show More ({channels.length - renderLimit} remaining)
                </button>
              )}
            </>
          )}
        </div>
      </aside>
    </>
  );
});
