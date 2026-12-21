import type { TerritoryId, UrbanTier } from '../types';

import catLihuaUrl from '../assets/pixel/cat-lihua.png';
import catOrangeUrl from '../assets/pixel/cat-orange.png';
import catCalicoUrl from '../assets/pixel/cat-calico.png';
import catBlackUrl from '../assets/pixel/cat-black.png';
import catTuxedoUrl from '../assets/pixel/cat-tuxedo.png';
import catWhiteUrl from '../assets/pixel/cat-white.png';
import catBshUrl from '../assets/pixel/cat-bsh.png';
import catRagdollUrl from '../assets/pixel/cat-ragdoll.png';
import catSphynxUrl from '../assets/pixel/cat-sphynx.png';
import catFoldUrl from '../assets/pixel/cat-fold.png';
import catGarfieldUrl from '../assets/pixel/cat-garfield.png';
import catSiameseUrl from '../assets/pixel/cat-siamese.png';

import dogTugouUrl from '../assets/pixel/dog-tugou.png';
import dogBlackTugouUrl from '../assets/pixel/dog-black-tugou.png';
import dogMixedPupUrl from '../assets/pixel/dog-mixed-pup.png';
import dogPoodleUrl from '../assets/pixel/dog-poodle.png';
import dogCorgiUrl from '../assets/pixel/dog-corgi.png';
import dogShibaUrl from '../assets/pixel/dog-shiba.png';
import dogFrenchieUrl from '../assets/pixel/dog-frenchie.png';
import dogBorderUrl from '../assets/pixel/dog-border.png';
import dogGoldenUrl from '../assets/pixel/dog-golden.png';
import dogHuskyUrl from '../assets/pixel/dog-husky.png';
import dogSamoyedUrl from '../assets/pixel/dog-samoyed.png';
import dogRestrictedUrl from '../assets/pixel/dog-restricted.png';

import catLihuaActionsUrl from '../assets/pixel/cat-lihua-actions.png';
import catOrangeActionsUrl from '../assets/pixel/cat-orange-actions.png';
import catCalicoActionsUrl from '../assets/pixel/cat-calico-actions.png';
import catBlackActionsUrl from '../assets/pixel/cat-black-actions.png';
import catTuxedoActionsUrl from '../assets/pixel/cat-tuxedo-actions.png';
import catWhiteActionsUrl from '../assets/pixel/cat-white-actions.png';
import catBshActionsUrl from '../assets/pixel/cat-bsh-actions.png';
import catRagdollActionsUrl from '../assets/pixel/cat-ragdoll-actions.png';
import catSphynxActionsUrl from '../assets/pixel/cat-sphynx-actions.png';
import catFoldActionsUrl from '../assets/pixel/cat-fold-actions.png';
import catGarfieldActionsUrl from '../assets/pixel/cat-garfield-actions.png';
import catSiameseActionsUrl from '../assets/pixel/cat-siamese-actions.png';

import dogTugouActionsUrl from '../assets/pixel/dog-tugou-actions.png';
import dogBlackTugouActionsUrl from '../assets/pixel/dog-black-tugou-actions.png';
import dogMixedPupActionsUrl from '../assets/pixel/dog-mixed-pup-actions.png';
import dogPoodleActionsUrl from '../assets/pixel/dog-poodle-actions.png';
import dogCorgiActionsUrl from '../assets/pixel/dog-corgi-actions.png';
import dogShibaActionsUrl from '../assets/pixel/dog-shiba-actions.png';
import dogFrenchieActionsUrl from '../assets/pixel/dog-frenchie-actions.png';
import dogBorderActionsUrl from '../assets/pixel/dog-border-actions.png';
import dogGoldenActionsUrl from '../assets/pixel/dog-golden-actions.png';
import dogHuskyActionsUrl from '../assets/pixel/dog-husky-actions.png';
import dogSamoyedActionsUrl from '../assets/pixel/dog-samoyed-actions.png';
import dogRestrictedActionsUrl from '../assets/pixel/dog-restricted-actions.png';

import backdropCatBoxUrl from '../assets/pixel/backdrop-cat-box.png';
import backdropRuralDogsUrl from '../assets/pixel/backdrop-rural-dogs.png';

import sceneCompoundUrl from '../assets/pixel/scene-compound.png';
import sceneMarketUrl from '../assets/pixel/scene-market.png';
import sceneIndustrialUrl from '../assets/pixel/scene-industrial.png';
import sceneParkUrl from '../assets/pixel/scene-park.png';
import sceneRuralUrl from '../assets/pixel/scene-rural.png';
import sceneIndoorUrl from '../assets/pixel/scene-indoor.png';

import introCatBoxBgUrl from '../assets/pixel/intro-cat-box-bg.png';
import introMomTabbyUrl from '../assets/pixel/intro-mom-tabby.png';
import introKittenBlackUrl from '../assets/pixel/intro-kitten-black.png';
import introKittenCalicoUrl from '../assets/pixel/intro-kitten-calico.png';
import introKittenOrangeUrl from '../assets/pixel/intro-kitten-orange.png';
import introKittenTabbyUrl from '../assets/pixel/intro-kitten-tabby.png';

import introRuralDogsBgUrl from '../assets/pixel/intro-rural-dogs-bg.png';
import introDogYellowUrl from '../assets/pixel/intro-dog-yellow.png';
import introDogBlackTanUrl from '../assets/pixel/intro-dog-blacktan.png';
import introDogMottledUrl from '../assets/pixel/intro-dog-mottled.png';

/**
 * 全量真像素 PNG 素材注册表（24 品种 + 2 套首页全景 + 6 套局内核心舞台 + 2 套片头分层场景/角色）。
 * 配合 vite-plugin-singlefile，小体积索引色 PNG 会被自动内联进单文件 HTML，保持离线可运行。
 */
const PET_SPRITE_URLS: Partial<Record<string, string>> = {
  'cat-lihua': catLihuaUrl,
  'cat-orange': catOrangeUrl,
  'cat-calico': catCalicoUrl,
  'cat-black': catBlackUrl,
  'cat-tuxedo': catTuxedoUrl,
  'cat-white': catWhiteUrl,
  'cat-bsh': catBshUrl,
  'cat-ragdoll': catRagdollUrl,
  'cat-sphynx': catSphynxUrl,
  'cat-fold': catFoldUrl,
  'cat-garfield': catGarfieldUrl,
  'cat-siamese': catSiameseUrl,
  'dog-tugou': dogTugouUrl,
  'dog-black-tugou': dogBlackTugouUrl,
  'dog-mixed-pup': dogMixedPupUrl,
  'dog-poodle': dogPoodleUrl,
  'dog-corgi': dogCorgiUrl,
  'dog-shiba': dogShibaUrl,
  'dog-frenchie': dogFrenchieUrl,
  'dog-border': dogBorderUrl,
  'dog-golden': dogGoldenUrl,
  'dog-husky': dogHuskyUrl,
  'dog-samoyed': dogSamoyedUrl,
  'dog-restricted': dogRestrictedUrl,
};

/** 24 品种 256×64 四动作精灵表（0:迈步A / 1:迈步B / 2:蜷缩打盹 / 3:开心跃起） */
const PET_ACTION_SHEET_URLS: Partial<Record<string, string>> = {
  'cat-lihua': catLihuaActionsUrl,
  'cat-orange': catOrangeActionsUrl,
  'cat-calico': catCalicoActionsUrl,
  'cat-black': catBlackActionsUrl,
  'cat-tuxedo': catTuxedoActionsUrl,
  'cat-white': catWhiteActionsUrl,
  'cat-bsh': catBshActionsUrl,
  'cat-ragdoll': catRagdollActionsUrl,
  'cat-sphynx': catSphynxActionsUrl,
  'cat-fold': catFoldActionsUrl,
  'cat-garfield': catGarfieldActionsUrl,
  'cat-siamese': catSiameseActionsUrl,
  'dog-tugou': dogTugouActionsUrl,
  'dog-black-tugou': dogBlackTugouActionsUrl,
  'dog-mixed-pup': dogMixedPupActionsUrl,
  'dog-poodle': dogPoodleActionsUrl,
  'dog-corgi': dogCorgiActionsUrl,
  'dog-shiba': dogShibaActionsUrl,
  'dog-frenchie': dogFrenchieActionsUrl,
  'dog-border': dogBorderActionsUrl,
  'dog-golden': dogGoldenActionsUrl,
  'dog-husky': dogHuskyActionsUrl,
  'dog-samoyed': dogSamoyedActionsUrl,
  'dog-restricted': dogRestrictedActionsUrl,
};

const BACKDROP_IMAGE_URLS: Partial<Record<string, string>> = {
  'cat-box': backdropCatBoxUrl,
  'rural-dogs': backdropRuralDogsUrl,
};

export type SceneArtKey = 'compound' | 'market' | 'industrial' | 'park' | 'rural' | 'indoor';

const SCENE_IMAGE_URLS: Record<SceneArtKey, string> = {
  compound: sceneCompoundUrl,
  market: sceneMarketUrl,
  industrial: sceneIndustrialUrl,
  park: sceneParkUrl,
  rural: sceneRuralUrl,
  indoor: sceneIndoorUrl,
};

const imageCache = new Map<string, HTMLImageElement>();
const loadListeners = new Set<() => void>();

function notifyLoaded(): void {
  for (const cb of loadListeners) {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  }
}

function getOrLoadImage(url: string | undefined): HTMLImageElement | null {
  if (!url || typeof Image === 'undefined') return null;

  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.decoding = 'async';
    img.onload = () => notifyLoaded();
    img.src = url;
    imageCache.set(url, img);
  }

  return img.complete && img.naturalWidth > 0 ? img : null;
}

/** 订阅素材解码完成事件（用于静态画布在首次解码后立刻重绘） */
export function onPixelAssetLoaded(listener: () => void): () => void {
  loadListeners.add(listener);
  return () => {
    loadListeners.delete(listener);
  };
}

/** 获取已解码的宠物真像素立绘；若未配置或尚未加载完成则返回 null（自动回退程序化绘制） */
export function getLoadedPetSprite(breedId: string): HTMLImageElement | null {
  return getOrLoadImage(PET_SPRITE_URLS[breedId]);
}

/** 获取已解码的宠物 4 动作真像素精灵表（256×64）；未就绪返回 null */
export function getLoadedPetActionSheet(breedId: string): HTMLImageElement | null {
  return getOrLoadImage(PET_ACTION_SHEET_URLS[breedId]);
}

/** 获取已解码的首页视差场景真像素底图；未配置或尚未加载完成返回 null */
export function getLoadedBackdropImage(theme: string): HTMLImageElement | null {
  return getOrLoadImage(BACKDROP_IMAGE_URLS[theme]);
}

/** 将 14 类微领地 / 城乡梯度 / 室内状态映射到 6 张核心真像素舞台底图 */
export function resolveSceneArtKey(opts: {
  indoor?: boolean;
  territory?: TerritoryId;
  urban?: UrbanTier;
}): SceneArtKey {
  if (opts.indoor) return 'indoor';
  switch (opts.territory) {
    case 'wet-market':
    case 'commercial-street':
    case 'transit-hub':
    case 'underground-garage':
      return 'market';
    case 'industrial-yard':
    case 'riverbank-bridge':
      return 'industrial';
    case 'campus':
    case 'city-park':
      return 'park';
    case 'rural-field':
    case 'temple-hill':
      return 'rural';
    case 'old-compound':
    case 'urban-village':
    case 'town-alley':
    case 'hospital-yard':
      return 'compound';
    default:
      return opts.urban === 'rural-village' ? 'rural' : 'compound';
  }
}

/** 获取已解码的局内场景真像素底图；未加载完成返回 null（自动回退程序化绘制） */
export function getLoadedSceneImage(key: SceneArtKey): HTMLImageElement | null {
  return getOrLoadImage(SCENE_IMAGE_URLS[key]);
}

export interface LoadedIntroCatBoxAssets {
  bg: HTMLImageElement;
  momTabby: HTMLImageElement;
  kittens: readonly [
    HTMLImageElement,
    HTMLImageElement,
    HTMLImageElement,
    HTMLImageElement,
  ];
}

export interface LoadedIntroRuralDogsAssets {
  bg: HTMLImageElement;
  yellowDog: HTMLImageElement;
  blackTanDog: HTMLImageElement;
  mottledPup: HTMLImageElement;
}

/** 获取已全部解码完成的片头「墙根纸箱」分层真像素素材；任一未就绪返回 null（无缝回退程序化绘制） */
export function getLoadedIntroCatBoxAssets(): LoadedIntroCatBoxAssets | null {
  const bg = getOrLoadImage(introCatBoxBgUrl);
  const momTabby = getOrLoadImage(introMomTabbyUrl);
  const black = getOrLoadImage(introKittenBlackUrl);
  const calico = getOrLoadImage(introKittenCalicoUrl);
  const orange = getOrLoadImage(introKittenOrangeUrl);
  const tabby = getOrLoadImage(introKittenTabbyUrl);
  if (!bg || !momTabby || !black || !calico || !orange || !tabby) return null;
  return {
    bg,
    momTabby,
    kittens: [black, calico, orange, tabby],
  };
}

/** 获取已全部解码完成的片头「乡道黄昏」分层真像素素材；任一未就绪返回 null（无缝回退程序化绘制） */
export function getLoadedIntroRuralDogsAssets(): LoadedIntroRuralDogsAssets | null {
  const bg = getOrLoadImage(introRuralDogsBgUrl);
  const yellowDog = getOrLoadImage(introDogYellowUrl);
  const blackTanDog = getOrLoadImage(introDogBlackTanUrl);
  const mottledPup = getOrLoadImage(introDogMottledUrl);
  if (!bg || !yellowDog || !blackTanDog || !mottledPup) return null;
  return {
    bg,
    yellowDog,
    blackTanDog,
    mottledPup,
  };
}
