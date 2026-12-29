import type { ShaderSource } from '@vgpu/wgsl';
import caustics from './bg/caustics.wgsl';
import clean from './bg/clean.wgsl';
import grain from './bg/grain.wgsl';
import dither from './bg/dither.wgsl';
import halftone from './bg/halftone.wgsl';
import smoke from './bg/smoke.wgsl';
import ribbed from './bg/ribbed.wgsl';
import silk from './bg/silk.wgsl';
import pixel from './bg/pixel.wgsl';
import liquidmetal from './bg/liquidmetal.wgsl';
import thread from './bg/thread.wgsl';
import contour from './bg/contour.wgsl';
import prism from './bg/prism.wgsl';
import auroraglass from './bg/auroraglass.wgsl';
import meshgradient from './bg/meshgradient.wgsl';
import nebula from './bg/nebula.wgsl';
import kineticgrid from './bg/kineticgrid.wgsl';
import chromefluid from './bg/chromefluid.wgsl';

export const WGSL_BG_SHADERS: Record<string, ShaderSource> = {
  caustics,
  clean,
  grain,
  dither,
  halftone,
  smoke,
  ribbed,
  silk,
  pixel,
  liquidmetal,
  thread,
  contour,
  prism,
  auroraglass,
  meshgradient,
  nebula,
  kineticgrid,
  chromefluid
};
