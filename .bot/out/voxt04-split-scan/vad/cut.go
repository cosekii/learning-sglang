package vad

import "encoding/binary"

func Quietest(pcm []byte, from, to, window int) int {
	window = max(min(window, to-from), 1)
	sample := func(i int) float64 {
		return float64(int16(binary.LittleEndian.Uint16(pcm[i*2:]))) / 32768
	}
	var sum float64
	for i := from; i < from+window; i++ {
		sum += sample(i) * sample(i)
	}
	best, bestAt := sum, 0
	for off := 1; off <= to-from-window; off++ {
		leaving, entering := sample(from+off-1), sample(from+off+window-1)
		sum += entering*entering - leaving*leaving
		if sum < best {
			best, bestAt = sum, off
		}
	}
	return from + bestAt + window/2
}
