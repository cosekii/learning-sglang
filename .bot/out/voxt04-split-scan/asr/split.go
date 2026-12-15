package asr

import "measure/vad"

const SampleRate = 16000

func SplitPCM(pcm []byte, rate, max int) [][]byte {
	if rate <= 0 {
		rate = SampleRate
	}
	max &^= 1
	if max <= 0 {
		return [][]byte{pcm}
	}
	win, n := rate/10, max/2
	var out [][]byte
	for len(pcm) > max {
		cut := max
		if n-n*3/4 >= win {
			cut = vad.Quietest(pcm, n*3/4, n, win) * 2
		}
		out = append(out, pcm[:cut])
		pcm = pcm[cut:]
	}
	return append(out, pcm)
}
