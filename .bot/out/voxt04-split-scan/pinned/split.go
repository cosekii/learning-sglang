package pinned

import "encoding/binary"

const SampleRate = 16000

func SplitPCM(pcm []byte, rate, max int) [][]byte {
	if rate <= 0 {
		rate = SampleRate
	}
	max &^= 1
	if max <= 0 {
		return [][]byte{pcm}
	}
	win := rate / 10 * 2
	var out [][]byte
	for len(pcm) > max {
		cut, best := max, int64(-1)
		for end := max; end-win >= max*3/4; end -= win / 2 {
			if e := energy(pcm[end-win : end]); best < 0 || e < best {
				cut, best = (end-win/2)&^1, e
			}
		}
		out = append(out, pcm[:cut])
		pcm = pcm[cut:]
	}
	return append(out, pcm)
}

func energy(pcm []byte) int64 {
	var e int64
	for i := 0; i+1 < len(pcm); i += 2 {
		v := int64(int16(binary.LittleEndian.Uint16(pcm[i:])))
		e += v * v
	}
	return e
}
