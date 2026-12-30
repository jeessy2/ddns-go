package update

import (
	"reflect"
	"testing"
)

func TestAdditionalArchFor(t *testing.T) {
	tests := []struct {
		goarch string
		want   []string
	}{
		{goarch: "386", want: []string{"i386"}},
		{goarch: "amd64", want: []string{"x86_64"}},
		{goarch: "riscv64", want: []string{"riscv64"}},
		{goarch: "arm64", want: []string{}},
	}

	for _, tc := range tests {
		got := additionalArchFor(tc.goarch)
		if !reflect.DeepEqual(got, tc.want) {
			t.Errorf("additionalArchFor(%q) = %v, want %v", tc.goarch, got, tc.want)
		}
	}
}
