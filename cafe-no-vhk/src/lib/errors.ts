import type { StorageError } from '@/lib/storage'

export function storageErrorMessage(error: StorageError): string {
  switch (error) {
    case 'QUOTA_EXCEEDED':
      return '브라우저 저장 공간이 부족합니다. 불필요한 데이터를 삭제한 뒤 다시 시도하세요.'
    case 'WRITE_FAILED':
      return '데이터를 저장하지 못했습니다. 브라우저 설정을 확인하세요.'
    default:
      return '알 수 없는 저장 오류가 발생했습니다.'
  }
}

export function settlementSaveErrorMessage(
  error: 'NOT_FOUND' | 'DUPLICATE_DATE' | StorageError
): string {
  switch (error) {
    case 'DUPLICATE_DATE':
      return '해당 날짜에 이미 정산 내역이 있습니다. 다른 날짜를 선택하세요.'
    case 'NOT_FOUND':
      return '수정할 정산 내역을 찾을 수 없습니다. 목록을 새로고침하세요.'
    default:
      return storageErrorMessage(error)
  }
}
