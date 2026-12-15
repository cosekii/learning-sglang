package main

import (
	"encoding/binary"
	"fmt"

	"measure/asr"
	"measure/pinned"
)

const (
	rate  = 16000
	bytesPerSecond = 2 * rate
)

func loud(n int) []byte { return bytesRepeat(0x00, 0x40, n/2) }

func bytesRepeat(a, b byte, n int) []byte {
	out := make([]byte, 2*n)
	for i := 0; i < n; i++ { out[2*i], out[2*i+1] = a, b }
	return out
}

func secondsOf(pcm []byte, firstCut int) float64 { return float64(firstCut) / bytesPerSecond }

func main() {
	pcm := loud(10 * bytesPerSecond)
	pause := 85 * bytesPerSecond / 10
	clear(pcm[pause : pause+3*bytesPerSecond/10])

	cur := asr.SplitPCM(pcm, rate, 9*bytesPerSecond)
	pin := pinned.SplitPCM(pcm, rate, 9*bytesPerSecond)
	var joined []byte
	for _, p := range cur { joined = append(joined, p...) }
	lossless := len(joined) == len(pcm)
	fmt.Printf("current pieces=%d first cut=%d bytes = %.4f s pieces fit=%v lossless=%v\n", len(cur), len(cur[0]), secondsOf(pcm, len(cur[0])), len(cur[0]) <= 9*bytesPerSecond && len(cur[1]) <= 9*bytesPerSecond, lossless)
	fmt.Printf("pinned  pieces=%d first cut=%d bytes = %.4f s\n", len(pin), len(pin[0]), secondsOf(pcm, len(pin[0])))
	fmt.Printf("pause bytes %d..%d = %.2f..%.2f s\n", pause, pause+3*bytesPerSecond/10, float64(pause)/bytesPerSecond, float64(pause+3*bytesPerSecond/10)/bytesPerSecond)
	_ = binary.LittleEndian
}
