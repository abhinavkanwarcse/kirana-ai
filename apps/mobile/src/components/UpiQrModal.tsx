import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SvgXml } from 'react-native-svg';
import QRCode from 'qrcode';
import { X, CheckCircle2 } from 'lucide-react-native';
import { buildUpiPaymentUri, colors, formatINR, radii, spacing } from '@kirana/shared';

interface UpiQrModalProps {
  visible: boolean;
  upiId: string | null | undefined;
  shopName: string;
  amount: number;
  onClose: () => void;
  onConfirmPaid: () => void;
}

export function UpiQrModal({
  visible,
  upiId,
  shopName,
  amount,
  onClose,
  onConfirmPaid,
}: UpiQrModalProps) {
  const [svgXml, setSvgXml] = useState<string>('');

  useEffect(() => {
    if (!visible || !upiId || amount <= 0) {
      setSvgXml('');
      return;
    }
    const uri = buildUpiPaymentUri({ upiId, shopName, amount });
    QRCode.toString(uri, {
      type: 'svg',
      width: 220,
      margin: 1,
      color: { dark: '#053B27', light: '#FFFFFF' },
    })
      .then(setSvgXml)
      .catch(() => setSvgXml(''));
  }, [visible, upiId, shopName, amount]);

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Scan &amp; Pay via UPI</Text>
            <TouchableOpacity onPress={onClose}>
              <X color={colors.onSurface} size={22} />
            </TouchableOpacity>
          </View>

          {upiId ? (
            <View style={styles.qrBody}>
              <View style={styles.qrBox}>
                {svgXml ? <SvgXml xml={svgXml} width={220} height={220} /> : null}
              </View>
              <Text style={styles.amount}>{formatINR(amount)}</Text>
              <Text style={styles.upiText}>{upiId}</Text>
              <TouchableOpacity style={styles.confirmBtn} onPress={onConfirmPaid}>
                <CheckCircle2 color={colors.onPrimary} size={18} />
                <Text style={styles.confirmText}>Payment Received • Complete Sale</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.noUpiText}>
              Add your Shop UPI ID in Settings (or on the web dashboard) to generate a live UPI QR code.
            </Text>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.xl,
    gap: spacing.lg,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: colors.onSurface },
  qrBody: { alignItems: 'center', gap: spacing.md },
  qrBox: {
    backgroundColor: '#FFFFFF',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineVariant,
  },
  amount: { fontSize: 26, fontWeight: '700', color: colors.primary },
  upiText: { fontSize: 13, color: colors.onSurfaceVariant },
  confirmBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.sm,
  },
  confirmText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  noUpiText: { fontSize: 14, color: colors.onSurfaceVariant, textAlign: 'center', paddingVertical: spacing.lg },
});
