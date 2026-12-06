import type { Html } from 'effect/ui/html'

import { COIL_PIECES, coilShinePath } from './coilTrace'

const GRADIENT_ID = 'reepost-gradient'
const REVEAL_MASK_ID = 'reepost-reveal'
const SHINE_SOFTEN_ID = 'reepost-shine-soften'
const SHINE_MASK_ID = 'reepost-shine'
const SMOOTH_ID = 'reepost-smooth'

const GRADIENT_STOPS: ReadonlyArray<{ offset: string; color: string }> = [
  { offset: '0', color: '#2d388a' },
  { offset: '0.45', color: '#1f6fd1' },
  { offset: '0.8', color: '#00aeef' },
  { offset: '1', color: '#6fdcff' },
]

const gradientStops = <M>(h: Html.H<M>) =>
  GRADIENT_STOPS.map(stop =>
    h.stop.attrs({ offset: stop.offset, 'stop-color': stop.color }),
  )

const maskAttributes = {
  maskUnits: 'userSpaceOnUse',
  x: '-5',
  y: '-5',
  width: '65',
  height: '65',
}

// NOTE: the coil is drawn by revealing its pieces in order (see
// src/coilTrace.ts). A piece shows once the drawing passes its progress and
// hides once the erasing does.
const revealMask = <M>(h: Html.H<M>) =>
  h.mask
    .id(REVEAL_MASK_ID)
    .attrs(maskAttributes)
    .children(
      COIL_PIECES.map(([progress, width, d]) =>
        h.path
          .class('logo-reveal-cell')
          .attrs({
            d,
            fill: 'none',
            stroke: 'white',
            'stroke-width': width.toString(),
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          })
          .style({ '--cell-progress': progress.toString() }),
      ),
    )

// NOTE: the filter primitives have no named builder on h, so they are built
// with h.el; inside an <svg> they are created in the SVG namespace.
const shineMask = <M>(h: Html.H<M>) => [
  h.filter
    .id(SHINE_SOFTEN_ID)
    .attrs({ x: '-20%', y: '-20%', width: '140%', height: '140%' })
    .children(h.el('feGaussianBlur').attrs({ stdDeviation: '0.6' })),
  h.mask
    .id(SHINE_MASK_ID)
    .attrs(maskAttributes)
    .children(
      h.path.class('logo-shine-trail').attrs({
        d: coilShinePath,
        fill: 'none',
        stroke: 'white',
        'stroke-width': '3',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        pathLength: '1',
        filter: `url(#${SHINE_SOFTEN_ID})`,
      }),
    ),
]

// NOTE: blur then re-sharpen the alpha. Corners, steps between reveal cells and
// the cut at the drawing front come out rounded like a marker tip, while straight
// edges and the stroke's thickness stay where they are.
const smoothEdges = <M>(h: Html.H<M>) =>
  h.filter
    .id(SMOOTH_ID)
    .attrs({
      x: '-10%',
      y: '-10%',
      width: '120%',
      height: '120%',
      'color-interpolation-filters': 'sRGB',
    })
    .children(
      h.el('feGaussianBlur').attrs({
        in: 'SourceGraphic',
        stdDeviation: '0.35',
      }),
      h.el('feComponentTransfer').children(
        h.el('feFuncA').attrs({
          type: 'linear',
          slope: '8',
          intercept: '-3.5',
        }),
      ),
    )

const definitions = <M>(h: Html.H<M>) =>
  h.defs.children(
    h.linearGradient
      .id(GRADIENT_ID)
      .attrs({
        gradientUnits: 'userSpaceOnUse',
        x1: '0',
        y1: '41',
        x2: '53',
        y2: '15.4',
      })
      .children(gradientStops(h)),
    revealMask(h),
    shineMask(h),
    smoothEdges(h),
  )

const paint = <M>(h: Html.H<M>, fill: string) =>
  h.rect.attrs({ x: '-3', y: '-3', width: '59', height: '57', fill })

export const logo = <M>(h: Html.H<M>) =>
  h.svg
    .class('logo')
    .attrs({
      xmlns: 'http://www.w3.org/2000/svg',
      viewBox: '-3 -3 59 57',
      'aria-hidden': 'true',
    })
    .children(
      definitions(h),
      h.g
        .class('logo-smooth')
        .attr('filter', `url(#${SMOOTH_ID})`)
        .children(
          h.g
            .class('logo-coil')
            .attr('mask', `url(#${REVEAL_MASK_ID})`)
            .children(
              paint(h, `url(#${GRADIENT_ID})`),
              h.g
                .class('logo-shine')
                .attr('mask', `url(#${SHINE_MASK_ID})`)
                .children(paint(h, 'white')),
            ),
        ),
    )
