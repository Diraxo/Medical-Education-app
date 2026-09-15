import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { useTheme } from '@/theme/useTheme';
import { services } from '@/services';
import type { VideoSource } from '@/types/video';
import type { UUID } from '@/types/entities';

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const QUALITIES = ['Auto', '1080p', '720p', '480p'];

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

interface VideoPlayerProps {
  videoSource: VideoSource;
  userId: UUID;
  initialPositionSeconds?: number;
  posterUrl?: string;
  hasPrevious?: boolean;
  hasNext?: boolean;
  onPressPrevious?: () => void;
  onPressNext?: () => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onNearComplete?: () => void;
}

export function VideoPlayer(props: VideoPlayerProps) {
  const theme = useTheme();
  const [resolvedUri, setResolvedUri] = useState<string>();
  const [resolveError, setResolveError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    setResolvedUri(undefined);
    setResolveError(undefined);
    services.video
      .resolvePlaybackUri(props.videoSource, props.userId)
      .then((playback) => {
        if (!cancelled) setResolvedUri(playback.uri);
      })
      .catch((e) => {
        if (!cancelled) setResolveError(e instanceof Error ? e.message : 'Could not load video');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.videoSource.id, props.userId]);

  if (resolveError) {
    return (
      <View style={[styles.placeholder, { backgroundColor: theme.colors.surfaceSunken }]}>
        <Ionicons name="alert-circle-outline" size={28} color="#fff" />
        <Text style={styles.placeholderText}>{resolveError}</Text>
      </View>
    );
  }

  if (!resolvedUri) {
    return (
      <View style={[styles.placeholder, { backgroundColor: theme.colors.surfaceSunken }]}>
        <ActivityIndicator color="#fff" />
      </View>
    );
  }

  return <VideoPlayerInner {...props} uri={resolvedUri} />;
}

function VideoPlayerInner(props: VideoPlayerProps & { uri: string }) {
  const theme = useTheme();
  const videoViewRef = useRef<VideoView>(null);
  const player = useVideoPlayer(props.uri);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(props.initialPositionSeconds ?? 0);
  const [duration, setDuration] = useState(props.videoSource.durationSeconds);
  const [seeking, setSeeking] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [qualityMenuOpen, setQualityMenuOpen] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality, setQuality] = useState('Auto');
  const [muted, setMuted] = useState(false);
  const [captionsHint, setCaptionsHint] = useState(false);
  const nearCompleteFired = useRef(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);

  useEffect(() => {
    player.timeUpdateEventInterval = 1;
    player.loop = false;
    if (props.initialPositionSeconds && props.initialPositionSeconds > 1) {
      player.currentTime = props.initialPositionSeconds;
    }
    player.play();

    const interval = setInterval(() => {
      const t = player.currentTime;
      setCurrentTime(t);
      setPlaying(player.playing);
      if (player.duration > 0) {
        setDuration(player.duration);
        props.onProgress?.(t, player.duration);
        if (!nearCompleteFired.current && t / player.duration >= 0.95) {
          nearCompleteFired.current = true;
          props.onNearComplete?.();
        }
      }
    }, 500);
    progressIntervalRef.current = interval;

    return () => {
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player]);

  const resetHideTimer = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowControls(false), 3200);
  };

  useEffect(() => {
    resetHideTimer();
    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);

  const toggleControls = () => {
    setShowControls((prev) => {
      const next = !prev;
      if (next) resetHideTimer();
      return next;
    });
  };

  const togglePlay = () => {
    if (player.playing) player.pause();
    else player.play();
    resetHideTimer();
  };

  const cycleSpeed = (value: number) => {
    player.playbackRate = value;
    setSpeed(value);
    setSpeedMenuOpen(false);
  };

  const toggleMute = () => {
    player.muted = !player.muted;
    setMuted(player.muted);
  };

  const seekBy = (deltaSeconds: number) => {
    const next = Math.max(0, Math.min(duration, currentTime + deltaSeconds));
    player.currentTime = next;
    setCurrentTime(next);
    resetHideTimer();
  };

  return (
    <Pressable onPress={toggleControls} style={styles.wrap}>
      <VideoView ref={videoViewRef} player={player} style={styles.videoView} nativeControls={false} contentFit="contain" />

      {showControls ? (
        <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(150)} style={styles.overlay} pointerEvents="box-none">
          <View style={styles.topRow}>
            <View style={{ flex: 1 }} />
            <TouchableOpacity onPress={() => setCaptionsHint((v) => !v)} style={styles.iconButton} accessibilityLabel="Captions">
              <Ionicons name={props.videoSource.captionsAvailable ? 'document-text' : 'document-text-outline'} size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setQualityMenuOpen(true)} style={styles.iconButton}>
              <Text style={styles.qualityLabel}>{quality}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setSpeedMenuOpen(true)} style={styles.iconButton}>
              <Text style={styles.qualityLabel}>{speed}x</Text>
            </TouchableOpacity>
          </View>

          {captionsHint ? (
            <View style={styles.captionsHint}>
              <Text style={styles.captionsHintText}>Captions are coming soon for this lesson.</Text>
            </View>
          ) : null}

          <View style={styles.centerRow}>
            {props.hasPrevious ? (
              <TouchableOpacity onPress={props.onPressPrevious} style={styles.sideButton}>
                <Ionicons name="play-skip-back" size={26} color="#fff" />
              </TouchableOpacity>
            ) : (
              <View style={styles.sideButton} />
            )}

            <TouchableOpacity onPress={() => seekBy(-10)} style={styles.sideButton}>
              <Ionicons name="play-back" size={24} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity onPress={togglePlay} style={styles.playButton}>
              <Ionicons name={playing ? 'pause' : 'play'} size={30} color="#0F1F1B" style={playing ? undefined : { marginLeft: 3 }} />
            </TouchableOpacity>

            <TouchableOpacity onPress={() => seekBy(10)} style={styles.sideButton}>
              <Ionicons name="play-forward" size={24} color="#fff" />
            </TouchableOpacity>

            {props.hasNext ? (
              <TouchableOpacity onPress={props.onPressNext} style={styles.sideButton}>
                <Ionicons name="play-skip-forward" size={26} color="#fff" />
              </TouchableOpacity>
            ) : (
              <View style={styles.sideButton} />
            )}
          </View>

          <View style={styles.bottomRow}>
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
            <Slider
              style={styles.slider}
              minimumValue={0}
              maximumValue={Math.max(duration, 1)}
              value={currentTime}
              minimumTrackTintColor={theme.colors.brand}
              maximumTrackTintColor="rgba(255,255,255,0.35)"
              thumbTintColor="#fff"
              onSlidingStart={() => setSeeking(true)}
              onValueChange={(v) => setCurrentTime(v)}
              onSlidingComplete={(v) => {
                player.currentTime = v;
                setSeeking(false);
                resetHideTimer();
              }}
            />
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
            <TouchableOpacity onPress={toggleMute} style={styles.smallIconButton}>
              <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={18} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => videoViewRef.current?.enterFullscreen()} style={styles.smallIconButton}>
              <Ionicons name="expand" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </Animated.View>
      ) : null}

      <SelectorModal
        visible={speedMenuOpen}
        onClose={() => setSpeedMenuOpen(false)}
        title="Playback speed"
        options={SPEEDS.map((v) => ({ label: `${v}x`, value: v, selected: v === speed }))}
        onSelect={(v) => cycleSpeed(v as number)}
      />
      <SelectorModal
        visible={qualityMenuOpen}
        onClose={() => setQualityMenuOpen(false)}
        title="Quality"
        options={QUALITIES.map((q) => ({ label: q, value: q, selected: q === quality }))}
        onSelect={(v) => {
          setQuality(v as string);
          setQualityMenuOpen(false);
        }}
        footnote="Mock stream — quality switching has no effect on Phase 1 sample video."
      />
    </Pressable>
  );
}

function SelectorModal<T extends string | number>({
  visible,
  onClose,
  title,
  options,
  onSelect,
  footnote,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  options: { label: string; value: T; selected: boolean }[];
  onSelect: (value: T) => void;
  footnote?: string;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={modalStyles.backdrop} onPress={onClose}>
        <Pressable style={modalStyles.sheet} onPress={(e) => e.stopPropagation()}>
          <Text style={modalStyles.title}>{title}</Text>
          {options.map((opt) => (
            <TouchableOpacity key={String(opt.value)} onPress={() => onSelect(opt.value)} style={modalStyles.row}>
              <Text style={modalStyles.rowLabel}>{opt.label}</Text>
              {opt.selected ? <Ionicons name="checkmark" size={18} color="#fff" /> : null}
            </TouchableOpacity>
          ))}
          {footnote ? <Text style={modalStyles.footnote}>{footnote}</Text> : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', height: 230, backgroundColor: '#000' },
  videoView: { width: '100%', height: '100%' },
  placeholder: { width: '100%', height: 230, alignItems: 'center', justifyContent: 'center', gap: 8 },
  placeholderText: { color: '#fff', fontSize: 13, paddingHorizontal: 24, textAlign: 'center' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.28)', justifyContent: 'space-between' },
  topRow: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 6 },
  iconButton: { paddingHorizontal: 8, paddingVertical: 6 },
  qualityLabel: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 12 },
  captionsHint: { position: 'absolute', top: 44, right: 10, maxWidth: 220, backgroundColor: 'rgba(0,0,0,0.75)', borderRadius: 10, padding: 10 },
  captionsHintText: { color: '#fff', fontSize: 11.5, fontFamily: 'Inter_400Regular' },
  centerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 },
  sideButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  playButton: { width: 56, height: 56, borderRadius: 28, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingBottom: 8, gap: 4 },
  slider: { flex: 1, height: 30 },
  timeText: { color: '#fff', fontFamily: 'Inter_500Medium', fontSize: 11 },
  smallIconButton: { paddingHorizontal: 6, paddingVertical: 6 },
});

const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#16302B', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 30 },
  title: { color: '#fff', fontFamily: 'Inter_600SemiBold', fontSize: 15, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  rowLabel: { color: '#fff', fontFamily: 'Inter_400Regular', fontSize: 14 },
  footnote: { color: 'rgba(255,255,255,0.6)', fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 10 },
});
