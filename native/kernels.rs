#![no_std]

use core::arch::wasm32::*;
use core::panic::PanicInfo;
use core::ptr::{addr_of, addr_of_mut};

const PAGE: usize = 65536;
const STILL_FRAMES: u8 = 20;
const STILL_JUMP: u8 = 9;
const BODY_LEVEL: f32 = 0.45;
const PART_FLOATS: usize = 20;

static mut TOP: usize = 0;

extern "C" {
    static __heap_base: u8;
}

#[panic_handler]
fn halt(_: &PanicInfo) -> ! {
    unreachable()
}

#[no_mangle]
pub unsafe extern "C" fn reserve(bytes: usize) -> usize {
    let top = *addr_of!(TOP);
    let start = if top == 0 { addr_of!(__heap_base) as usize } else { top };
    let start = (start + 15) & !15;
    let end = start + bytes + 16;
    let have = memory_size(0) * PAGE;
    if end > have && memory_grow(0, (end - have).div_ceil(PAGE)) == usize::MAX {
        return 0;
    }
    *addr_of_mut!(TOP) = end;
    start
}

#[inline(always)]
unsafe fn load3(p: *const f32) -> v128 {
    v128_load32_lane::<2>(v128_load64_zero(p as *const u64), p.add(2) as *const u32)
}

#[inline(always)]
unsafe fn store3(p: *mut f32, v: v128) {
    v128_store64_lane::<0>(v, p as *mut u64);
    v128_store32_lane::<2>(v, p.add(2) as *mut u32);
}

#[inline(always)]
unsafe fn blend(into: &mut [v128; 4], bone: *const f32, weight: f32) {
    let w = f32x4_splat(weight);
    for (c, column) in into.iter_mut().enumerate() {
        *column = f32x4_add(*column, f32x4_mul(v128_load(bone.add(c * 4) as *const v128), w));
    }
}

#[inline(always)]
fn turn(m: &[v128; 4], p: v128) -> v128 {
    let x = f32x4_mul(m[0], i32x4_shuffle::<0, 0, 0, 0>(p, p));
    let y = f32x4_mul(m[1], i32x4_shuffle::<1, 1, 1, 1>(p, p));
    let z = f32x4_mul(m[2], i32x4_shuffle::<2, 2, 2, 2>(p, p));
    f32x4_add(f32x4_add(x, y), z)
}

#[no_mangle]
pub unsafe extern "C" fn skin(
    count: usize,
    part: *const u16,
    place: *const f32,
    bone: *const u16,
    weight: *const f32,
    normal: *const f32,
    parts: *const f32,
    out: *mut f32,
    out_normal: *mut f32,
    bounds: *mut f32,
) {
    let mut low = f32x4_splat(f32::INFINITY);
    let mut high = f32x4_splat(f32::NEG_INFINITY);
    for i in 0..count {
        let body = parts.add(*part.add(i) as usize * PART_FLOATS);
        let w = weight.add(i * 4);
        let mut shift = v128_load(body.add(12) as *const v128);
        let mut m = [f32x4_splat(0.0); 4];
        if *w > 0.0 {
            let bones = *(body.add(16) as *const u32) as *const f32;
            let b = bone.add(i * 4);
            for j in 0..4 {
                if *w.add(j) <= 0.0 {
                    break;
                }
                blend(&mut m, bones.add(*b.add(j) as usize * 16), *w.add(j));
            }
            shift = f32x4_add(shift, m[3]);
        } else {
            for c in 0..3 {
                m[c] = v128_load(body.add(c * 4) as *const v128);
            }
        }
        let p = f32x4_add(turn(&m, load3(place.add(i * 3))), shift);
        store3(out.add(i * 3), p);
        low = f32x4_pmin(low, p);
        high = f32x4_pmax(high, p);
        if !normal.is_null() {
            let n = turn(&m, load3(normal.add(i * 3)));
            let sq = f32x4_mul(n, n);
            let sum = f32x4_extract_lane::<0>(sq) + f32x4_extract_lane::<1>(sq) + f32x4_extract_lane::<2>(sq);
            let len = f32x4_extract_lane::<0>(f32x4_sqrt(f32x4_splat(sum)));
            store3(out_normal.add(i * 3), f32x4_div(n, f32x4_splat(if len > 0.0 { len } else { 1.0 })));
        }
    }
    v128_store(bounds as *mut v128, low);
    v128_store(bounds.add(4) as *mut v128, high);
}

#[repr(C)]
pub struct Motion {
    cols: u32,
    rows: u32,
    rgb: *const u8,
    back: *mut f32,
    prev: *mut u8,
    still: *mut u8,
    now: *mut f32,
    tmp: *mut f32,
    energy: *mut f32,
    body: *mut u32,
    alpha: *mut u8,
}

#[inline(always)]
unsafe fn planes(p: *const u8) -> [v128; 3] {
    let a = v128_load(p as *const v128);
    let b = v128_load(p.add(16) as *const v128);
    let c = v128_load(p.add(32) as *const v128);
    let r = i8x16_shuffle::<0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 0, 0, 0, 0, 0>(a, b);
    let g = i8x16_shuffle::<1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 0, 0, 0, 0, 0>(a, b);
    let l = i8x16_shuffle::<2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 0, 0, 0, 0, 0, 0>(a, b);
    [
        i8x16_shuffle::<0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 17, 20, 23, 26, 29>(r, c),
        i8x16_shuffle::<0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 18, 21, 24, 27, 30>(g, c),
        i8x16_shuffle::<0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 16, 19, 22, 25, 28, 31>(l, c),
    ]
}

#[inline(always)]
fn widen(v: v128) -> [v128; 4] {
    let low = u16x8_extend_low_u8x16(v);
    let high = u16x8_extend_high_u8x16(v);
    [
        f32x4_convert_u32x4(u32x4_extend_low_u16x8(low)),
        f32x4_convert_u32x4(u32x4_extend_high_u16x8(low)),
        f32x4_convert_u32x4(u32x4_extend_low_u16x8(high)),
        f32x4_convert_u32x4(u32x4_extend_high_u16x8(high)),
    ]
}

#[inline(always)]
fn spread_mask(v: v128) -> [v128; 4] {
    let low = i16x8_extend_low_i8x16(v);
    let high = i16x8_extend_high_i8x16(v);
    [
        i32x4_extend_low_i16x8(low),
        i32x4_extend_high_i16x8(low),
        i32x4_extend_low_i16x8(high),
        i32x4_extend_high_i16x8(high),
    ]
}

#[no_mangle]
pub unsafe extern "C" fn motion_start(m: &Motion) {
    let n = m.cols as usize * m.rows as usize;
    let full = (n + 15) & !15;
    for i in (0..n).step_by(16) {
        let color = planes(m.rgb.add(i * 3));
        for (c, plane) in color.iter().enumerate() {
            v128_store(m.prev.add(c * full + i) as *mut v128, *plane);
            for (q, part) in widen(*plane).iter().enumerate() {
                v128_store(m.back.add(c * full + i + q * 4) as *mut v128, *part);
            }
        }
        v128_store(m.still.add(i) as *mut v128, u8x16_splat(0));
        for q in 0..4 {
            v128_store(m.energy.add(i + q * 4) as *mut v128, f32x4_splat(0.0));
        }
    }
}

unsafe fn blur(m: &Motion, radius: usize) {
    let cols = m.cols as usize;
    let rows = m.rows as usize;
    let share = 1.0 / (radius * 2 + 1) as f32;
    let share4 = f32x4_splat(share);
    for y in 0..rows {
        let from = m.now.add(y * cols);
        let to = m.tmp.add(y * cols);
        let edge = |x: usize| {
            let mut sum = 0.0;
            for k in 0..=radius * 2 {
                sum += *from.add((x + k).saturating_sub(radius).min(cols - 1));
            }
            *to.add(x) = sum * share;
        };
        let mut x = 0;
        while x < radius.min(cols) {
            edge(x);
            x += 1;
        }
        while x + radius + 4 <= cols {
            let mut sum = v128_load(from.add(x - radius) as *const v128);
            for k in 1..=radius * 2 {
                sum = f32x4_add(sum, v128_load(from.add(x + k - radius) as *const v128));
            }
            v128_store(to.add(x) as *mut v128, f32x4_mul(sum, share4));
            x += 4;
        }
        while x < cols {
            edge(x);
            x += 1;
        }
    }
    for y in 0..rows {
        let to = m.now.add(y * cols);
        let line = |k: usize| m.tmp.add((y + k).saturating_sub(radius).min(rows - 1) * cols);
        let mut x = 0;
        while x + 4 <= cols {
            let mut sum = v128_load(line(0).add(x) as *const v128);
            for k in 1..=radius * 2 {
                sum = f32x4_add(sum, v128_load(line(k).add(x) as *const v128));
            }
            v128_store(to.add(x) as *mut v128, f32x4_mul(sum, share4));
            x += 4;
        }
        while x < cols {
            let mut sum = 0.0;
            for k in 0..=radius * 2 {
                sum += *line(k).add(x);
            }
            *to.add(x) = sum * share;
            x += 1;
        }
    }
}

#[no_mangle]
pub unsafe extern "C" fn motion_feed(m: &Motion, scale: f32, floor: f32, decay: f32, radius: usize) -> usize {
    let n = m.cols as usize * m.rows as usize;
    let full = (n + 15) & !15;
    let zero = f32x4_splat(0.0);
    let one = f32x4_splat(1.0);
    let scale4 = f32x4_splat(scale);
    let floor4 = f32x4_splat(floor);
    let mut moving = zero;
    for i in (0..n).step_by(16) {
        let color = planes(m.rgb.add(i * 3));
        let mut jump = u8x16_splat(0);
        for (c, plane) in color.iter().enumerate() {
            let at = m.prev.add(c * full + i) as *mut v128;
            let before = v128_load(at);
            jump = u8x16_max(jump, v128_or(u8x16_sub_sat(*plane, before), u8x16_sub_sat(before, *plane)));
            v128_store(at, *plane);
        }
        let rest = v128_load(m.still.add(i) as *const v128);
        let rest = v128_and(u8x16_add_sat(rest, u8x16_splat(1)), u8x16_lt(jump, u8x16_splat(STILL_JUMP)));
        v128_store(m.still.add(i) as *mut v128, rest);
        let settled = spread_mask(u8x16_gt(rest, u8x16_splat(STILL_FRAMES)));
        let wide = [widen(color[0]), widen(color[1]), widen(color[2])];
        for q in 0..4 {
            let rate = v128_bitselect(f32x4_splat(0.25), f32x4_splat(0.004), settled[q]);
            let mut gap = zero;
            for c in 0..3 {
                let at = m.back.add(c * full + i + q * 4) as *mut v128;
                let back = v128_load(at);
                let away = f32x4_sub(wide[c][q], back);
                gap = f32x4_pmax(gap, f32x4_abs(away));
                v128_store(at, f32x4_add(back, f32x4_mul(away, rate)));
            }
            let level = f32x4_pmin(one, f32x4_pmax(zero, f32x4_mul(f32x4_sub(gap, floor4), scale4)));
            v128_store(m.now.add(i + q * 4) as *mut v128, level);
            moving = f32x4_add(moving, level);
        }
    }
    let moved = f32x4_extract_lane::<0>(moving) + f32x4_extract_lane::<1>(moving) + f32x4_extract_lane::<2>(moving) + f32x4_extract_lane::<3>(moving);
    if moved > n as f32 * 0.55 {
        for i in (0..n).step_by(16) {
            let color = planes(m.rgb.add(i * 3));
            for (c, plane) in color.iter().enumerate() {
                for (q, part) in widen(*plane).iter().enumerate() {
                    let at = m.back.add(c * full + i + q * 4) as *mut v128;
                    let back = v128_load(at);
                    v128_store(at, f32x4_add(back, f32x4_mul(f32x4_sub(*part, back), f32x4_splat(0.6))));
                }
            }
        }
    }
    blur(m, radius);
    let decay4 = f32x4_splat(decay);
    let gate = f32x4_splat(BODY_LEVEL);
    let mut found = 0;
    for i in (0..n).step_by(16) {
        let mut codes = [zero; 4];
        for (q, code) in codes.iter_mut().enumerate() {
            let at = i + q * 4;
            let level = v128_load(m.now.add(at) as *const v128);
            let energy = m.energy.add(at) as *mut v128;
            let value = f32x4_pmax(f32x4_mul(v128_load(energy), decay4), level);
            v128_store(energy, value);
            let inside = f32x4_gt(level, gate);
            let mut bits = i32x4_bitmask(inside);
            while bits != 0 {
                let cell = at + bits.trailing_zeros() as usize;
                if cell < n {
                    *m.body.add(found) = cell as u32;
                    found += 1;
                }
                bits &= bits - 1;
            }
            let shade = i32x4_trunc_sat_f32x4(f32x4_add(f32x4_mul(value, f32x4_splat(127.0)), f32x4_splat(0.5)));
            *code = i32x4_add(i32x4_min(shade, i32x4_splat(127)), v128_and(inside, i32x4_splat(128)));
        }
        let packed = u8x16_narrow_i16x8(i16x8_narrow_i32x4(codes[0], codes[1]), i16x8_narrow_i32x4(codes[2], codes[3]));
        v128_store(m.alpha.add(i) as *mut v128, packed);
    }
    found
}
